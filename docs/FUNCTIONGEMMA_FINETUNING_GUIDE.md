# FunctionGemma Fine-Tuning Guide

**Purpose**: Guide for fine-tuning FunctionGemma 270M to improve physics game command understanding

**Target Audience**: ML Engineers, API Developers

**Last Updated**: 2026-01-12

---

## Overview

This guide explains how to fine-tune FunctionGemma 270M to better understand:
- Game-specific primitives (ball, platform, goal)
- Physics terminology (heavy, bouncy, static)
- Spatial descriptions (top-left, above, near)
- Timing expressions (after 2 seconds, delayed)

---

## Prerequisites

1. **Hugging Face Account**: With access to `google/functiongemma-270m-it`
2. **GPU Access**: Recommended NVIDIA L4 or A100 (or Google Colab with GPU)
3. **Python 3.10+**
4. **Training Dataset**: `functiongemma_training_dataset.json` (provided)

---

## Setup

### 1. Install Dependencies

```bash
pip install torch tensorboard
pip install transformers datasets accelerate evaluate trl protobuf sentencepiece

# Optional: If you have a GPU that supports BF16 and flash attention
pip install flash-attn
```

### 2. Login to Hugging Face

```python
from huggingface_hub import login
login()  # Enter your HF token when prompted
```

---

## Dataset Preparation

### Load Dataset

```python
import json
from datasets import Dataset
from transformers.utils import get_json_schema

# Load training data
with open('functiongemma_training_dataset.json', 'r') as f:
    training_data = json.load(f)

dataset = Dataset.from_list(training_data)
```

### Define Tool Schema

```python
def add(
    shape: str,
    location: str,
    size: float = 1.0,
    rotation: int = 0,
    friction: float = 0.1,
    restitution: float = 0.0,
    mass: float = 1.0,
    delay: float = 0.0,
    static: bool = None,
    velocity: list = None,
    color: str = "red"
):
    """
    Add a physics object (shape) to the game scene with specified properties.

    Args:
        shape: The type of shape to add ('circle', 'square', 'line', 'ball', 'platform', 'block')
        location: Position as coordinates '5, 3' or named location 'center', 'top-left', etc.
        size: Size in grid units (0.1-10.0). Default 1.0. For lines, this is width.
        rotation: Rotation angle in degrees (0-360). Default 0.
        friction: Surface friction (0.0-1.0). 0=slippery, 1=sticky. Default 0.1.
        restitution: Bounciness (0.0-1.0). 0=no bounce, 1=perfect bounce. Default 0.0.
        mass: Mass/weight (1.0-10.0). 10.0 is 'heavy'. Default 1.0.
        delay: Delay in seconds before object appears. Default 0.0.
        static: If true, object is immovable. If false, affected by physics. Default null.
        velocity: Initial velocity [vx, vy]. Range -10 to 10 each. Default [0, 0].
        color: Color name or hex code. Default 'red'.
    """
    pass

TOOLS = [get_json_schema(add)]
DEFAULT_SYSTEM_MSG = "You are a model that can do function calling with the following functions"
```

### Convert to Conversational Format

```python
def create_conversation(sample):
    return {
        "messages": [
            {"role": "developer", "content": DEFAULT_SYSTEM_MSG},
            {"role": "user", "content": sample["user_content"]},
            {
                "role": "assistant",
                "tool_calls": [{
                    "type": "function",
                    "function": {
                        "name": sample["tool_name"],
                        "arguments": json.loads(sample["tool_arguments"])
                    }
                }]
            },
        ],
        "tools": TOOLS
    }

dataset = dataset.map(create_conversation, remove_columns=dataset.features, batched=False)
```

### Split Dataset

```python
# 80/20 train/test split
dataset = dataset.train_test_split(test_size=0.2, shuffle=True)

print(f"Training samples: {len(dataset['train'])}")
print(f"Test samples: {len(dataset['test'])}")
```

---

## Model Training

### Load Base Model

```python
import torch
from transformers import AutoTokenizer, AutoModelForCausalLM

base_model = "google/functiongemma-270m-it"

model = AutoModelForCausalLM.from_pretrained(
    base_model,
    dtype="auto",
    device_map="auto",
    attn_implementation="eager"  # Use "flash_attention_2" if available
)

tokenizer = AutoTokenizer.from_pretrained(base_model)

print(f"Device: {model.device}")
print(f"DType: {model.dtype}")
```

### Configure Training

```python
from trl import SFTConfig

torch_dtype = model.dtype

args = SFTConfig(
    output_dir="./functiongemma-270m-physics-game",
    max_length=512,
    packing=False,
    num_train_epochs=10,               # 8-10 epochs recommended
    per_device_train_batch_size=4,
    gradient_checkpointing=False,
    optim="adamw_torch_fused",
    logging_steps=1,
    eval_strategy="epoch",
    learning_rate=5e-5,                # 5e-5 recommended for this task
    fp16=True if torch_dtype == torch.float16 else False,
    bf16=True if torch_dtype == torch.bfloat16 else False,
    lr_scheduler_type="constant",
    push_to_hub=True,                  # Set False if not pushing
    report_to="tensorboard",
)
```

### Create Trainer

```python
from trl import SFTTrainer

trainer = SFTTrainer(
    model=model,
    args=args,
    train_dataset=dataset['train'],
    eval_dataset=dataset['test'],
    processing_class=tokenizer,
)
```

### Train Model

```python
# Start training
trainer.train()

# Save final model
trainer.save_model()
```

---

## Evaluation

### Check Success Rate

```python
def check_success_rate(dataset_split='test'):
    success_count = 0
    total = len(dataset[dataset_split])

    for idx, item in enumerate(dataset[dataset_split]):
        messages = [
            item["messages"][0],  # developer message
            item["messages"][1],  # user message
        ]

        inputs = tokenizer.apply_chat_template(
            messages,
            tools=TOOLS,
            add_generation_prompt=True,
            return_dict=True,
            return_tensors="pt"
        )

        out = model.generate(
            **inputs.to(model.device),
            pad_token_id=tokenizer.eos_token_id,
            max_new_tokens=128
        )

        output = tokenizer.decode(
            out[0][len(inputs["input_ids"][0]):],
            skip_special_tokens=False
        )

        expected_tool = item['messages'][2]['tool_calls'][0]['function']['name']
        expected_args = item['messages'][2]['tool_calls'][0]['function']['arguments']

        # Check if correct tool is called
        if expected_tool in output:
            # Check if critical arguments are present
            shape = expected_args.get('shape', '')
            location = expected_args.get('location', '')

            if shape in output and location in output:
                print(f"✅ {idx+1}. {item['messages'][1]['content']}")
                success_count += 1
            else:
                print(f"⚠️  {idx+1}. {item['messages'][1]['content']} (missing args)")
        else:
            print(f"❌ {idx+1}. {item['messages'][1]['content']}")

    print(f"\nSuccess Rate: {success_count}/{total} ({100*success_count/total:.1f}%)")
    return success_count / total

# Before training
print("=== BEFORE TRAINING ===")
baseline_rate = check_success_rate()

# After training (load fine-tuned model)
print("\n=== AFTER TRAINING ===")
finetuned_rate = check_success_rate()

print(f"\nImprovement: {100*(finetuned_rate - baseline_rate):.1f}%")
```

---

## Expected Results

### Before Fine-Tuning

Base FunctionGemma 270M typically achieves:
- **Success Rate**: 30-50% on game-specific commands
- **Common Issues**:
  - Doesn't recognize "ball" or "platform" aliases
  - Fails to infer "heavy" → mass: 10.0
  - Struggles with spatial terms like "top-left"
  - Doesn't parse timing expressions well

### After Fine-Tuning (8-10 epochs)

Fine-tuned model should achieve:
- **Success Rate**: 85-95% on game-specific commands
- **Improvements**:
  - ✅ Correctly maps "ball" → circle with friction: 0.1
  - ✅ Infers "heavy" → mass: 10.0
  - ✅ Parses "top left" → "top-left"
  - ✅ Understands "after 2 seconds" → delay: 2.0
  - ✅ Handles typos and variations

---

## Monitoring Training

### Using TensorBoard

```bash
tensorboard --logdir ./functiongemma-270m-physics-game
```

Navigate to `http://localhost:6006` to view:
- Training loss curve
- Validation loss curve
- Learning rate schedule

### Visualize Loss

```python
import matplotlib.pyplot as plt

# Extract training / validation loss
log_history = trainer.state.log_history

train_losses = [log["loss"] for log in log_history if "loss" in log]
epoch_train = [log["epoch"] for log in log_history if "loss" in log]
eval_losses = [log["eval_loss"] for log in log_history if "eval_loss" in log]
epoch_eval = [log["epoch"] for log in log_history if "eval_loss" in log]

# Plot
plt.plot(epoch_train, train_losses, label="Training Loss")
plt.plot(epoch_eval, eval_losses, label="Validation Loss")
plt.xlabel("Epoch")
plt.ylabel("Loss")
plt.title("Training and Validation Loss per Epoch")
plt.legend()
plt.grid(True)
plt.show()
```

---

## Deployment

### Option 1: Hugging Face Hub

If you used `push_to_hub=True`, your model is already on the Hub:
```
https://huggingface.co/<your-username>/functiongemma-270m-physics-game
```

### Option 2: Local Deployment

```python
# Load fine-tuned model
model = AutoModelForCausalLM.from_pretrained(
    "./functiongemma-270m-physics-game",
    dtype="auto",
    device_map="auto"
)

tokenizer = AutoTokenizer.from_pretrained(
    "./functiongemma-270m-physics-game"
)
```

### Option 3: Export to GGUF (for llama.cpp)

```bash
pip install gguf

python convert-hf-to-gguf.py \
    ./functiongemma-270m-physics-game \
    --outfile functiongemma-270m-physics-game.gguf \
    --outtype q8_0
```

---

## Integration with Physics Playground API

### Update API to Use Fine-Tuned Model

```python
# api/src/api/main.py

from transformers import AutoTokenizer, AutoModelForCausalLM

# Change model path
MODEL_ID = "<your-username>/functiongemma-270m-physics-game"

tokenizer = AutoTokenizer.from_pretrained(MODEL_ID)
model = AutoModelForCausalLM.from_pretrained(
    MODEL_ID,
    dtype="auto",
    device_map="auto"
)

# Rest of API code remains the same
```

### Test API with Fine-Tuned Model

```bash
curl -X POST http://localhost:8000/api/execute \
  -H "Content-Type: application/json" \
  -d '{"command": "add a heavy ball in the top left"}'
```

Expected response:
```json
{
  "tool": "add",
  "params": {
    "shape": "circle",
    "location": "top-left",
    "mass": 10.0,
    "friction": 0.1,
    "restitution": 0.0,
    "size": 1.0,
    "rotation": 0,
    "delay": 0.0,
    "static": null,
    "velocity": [0.0, 0.0],
    "color": "red"
  }
}
```

---

## Expanding the Dataset

As users play the game, collect their commands to expand the training dataset:

### Log User Commands

```python
# In your API
import json
from datetime import datetime

def log_command(user_command, api_response):
    log_entry = {
        "timestamp": datetime.now().isoformat(),
        "user_content": user_command,
        "tool_name": api_response.get("tool", "add"),
        "tool_arguments": json.dumps(api_response.get("params", {}))
    }

    with open("user_commands_log.jsonl", "a") as f:
        f.write(json.dumps(log_entry) + "\n")
```

### Periodically Re-train

1. **Collect 100+ new user commands**
2. **Review and clean data** (remove errors, duplicates)
3. **Add to training dataset**
4. **Re-train model** with expanded dataset
5. **Evaluate improvement**
6. **Deploy updated model**

---

## Troubleshooting

### Issue: Model doesn't improve

**Possible causes**:
- Learning rate too high/low
- Not enough training epochs
- Dataset too small or not diverse enough
- Model overfitting to training data

**Solutions**:
- Try learning rate 1e-5 or 1e-4
- Train for 12-15 epochs
- Add more diverse examples (variations, typos)
- Increase test split to 30%

### Issue: Model hallucinates properties

**Possible causes**:
- Training data has inconsistent defaults
- Model memorizes instead of generalizing

**Solutions**:
- Ensure consistent defaults in training data
- Add examples with explicit and implicit properties
- Add negative examples (commands without certain properties)

### Issue: GPU out of memory

**Solutions**:
- Reduce batch size to 2 or 1
- Enable gradient checkpointing
- Use smaller model (can't go smaller than 270M for FunctionGemma)
- Use CPU training (much slower)

---

## Best Practices

1. **Always use developer message**: The system prompt activates function calling mode
   ```python
   {"role": "developer", "content": "You are a model that can do function calling with the following functions"}
   ```

2. **Maintain consistent schema**: Don't change tool schema between training and inference

3. **Validate outputs**: Always parse and validate model outputs before using them

4. **Version control**: Tag each training run with version number and dataset used

5. **A/B Testing**: Deploy new model to subset of users first, compare metrics

---

## References

- [FunctionGemma Documentation](https://ai.google.dev/gemma/docs/functiongemma)
- [Fine-tuning with FunctionGemma Notebook](https://colab.research.google.com/github/google/generative-ai-docs/blob/main/site/en/gemma/docs/functiongemma/finetuning-with-functiongemma.ipynb)
- [Hugging Face TRL Library](https://huggingface.co/docs/trl)
- [COMMAND_IMPLEMENTATION_MAP.md](./COMMAND_IMPLEMENTATION_MAP.md)

---

## Support

For questions or issues:
- Check [COMMAND_IMPLEMENTATION_MAP.md](./COMMAND_IMPLEMENTATION_MAP.md) for expected API behavior
- Review FunctionGemma examples in `notebooks/`
- File an issue with API team

---

**Document Version**: 1.0
**Last Updated**: 2026-01-12
**Maintainers**: ML Team, API Team
