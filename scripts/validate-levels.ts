#!/usr/bin/env tsx
/**
 * Level Validator CLI
 *
 * Validates all JSON level files.
 * Usage: npm run validate:levels
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

// Get __dirname equivalent in ES modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Simple validation (no imports from src to avoid build complexity)
interface ValidationError {
  field: string;
  message: string;
  value?: any;
}

interface ValidationResult {
  valid: boolean;
  errors: ValidationError[];
  warnings: string[];
}

function validateLevel(levelData: any, filename: string): ValidationResult {
  const errors: ValidationError[] = [];
  const warnings: string[] = [];

  // Required fields
  const requiredFields = ['version', 'id', 'title', 'difficulty', 'description', 'world', 'entities', 'winCondition', 'solution'];

  for (const field of requiredFields) {
    if (!(field in levelData)) {
      errors.push({
        field,
        message: `Missing required field "${field}"`,
      });
    }
  }

  // Version format
  if (levelData.version && !/^\d+\.\d+\.\d+$/.test(levelData.version)) {
    errors.push({
      field: 'version',
      message: 'Invalid version format. Expected "X.Y.Z"',
      value: levelData.version,
    });
  }

  // ID validation
  if (typeof levelData.id !== 'number' || levelData.id < 0) {
    errors.push({
      field: 'id',
      message: 'Field "id" must be a non-negative integer',
      value: levelData.id,
    });
  }

  // Difficulty validation
  if (![1, 2, 3, 4].includes(levelData.difficulty)) {
    errors.push({
      field: 'difficulty',
      message: 'Field "difficulty" must be 1, 2, 3, or 4',
      value: levelData.difficulty,
    });
  }

  // World validation
  if (levelData.world) {
    if (!levelData.world.gravity || !Array.isArray(levelData.world.gravity) || levelData.world.gravity.length !== 2) {
      errors.push({
        field: 'world.gravity',
        message: 'Field "gravity" must be an array of 2 numbers',
        value: levelData.world.gravity,
      });
    }

    if (!levelData.world.bounds || !Array.isArray(levelData.world.bounds) || levelData.world.bounds.length !== 4) {
      errors.push({
        field: 'world.bounds',
        message: 'Field "bounds" must be an array of 4 numbers',
        value: levelData.world.bounds,
      });
    }
  }

  // Entities validation
  if (levelData.entities) {
    if (!Array.isArray(levelData.entities)) {
      errors.push({
        field: 'entities',
        message: 'Field "entities" must be an array',
        value: typeof levelData.entities,
      });
    } else if (levelData.entities.length === 0) {
      errors.push({
        field: 'entities',
        message: 'Entities array cannot be empty',
      });
    } else {
      // Check for required entity types
      const hasBall = levelData.entities.some((e: any) => e.type === 'ball');
      const hasGoal = levelData.entities.some((e: any) => e.type === 'goal');

      if (!hasBall) {
        errors.push({
          field: 'entities',
          message: 'Level must have at least one "ball" entity',
        });
      }

      if (!hasGoal) {
        errors.push({
          field: 'entities',
          message: 'Level must have at least one "goal" entity',
        });
      }

      // Validate each entity
      levelData.entities.forEach((entity: any, index: number) => {
        if (!entity.type) {
          errors.push({
            field: `entities[${index}].type`,
            message: 'Missing required field "type"',
          });
        }

        if (!entity.position || !Array.isArray(entity.position) || entity.position.length !== 2) {
          errors.push({
            field: `entities[${index}].position`,
            message: 'Field "position" must be an array of 2 numbers',
            value: entity.position,
          });
        }

        if (!entity.shape) {
          errors.push({
            field: `entities[${index}].shape`,
            message: 'Missing required field "shape"',
          });
        } else {
          if (!entity.shape.type) {
            errors.push({
              field: `entities[${index}].shape.type`,
              message: 'Missing required field "type"',
            });
          } else if (!['circle', 'rectangle', 'polygon'].includes(entity.shape.type)) {
            errors.push({
              field: `entities[${index}].shape.type`,
              message: 'Invalid shape type',
              value: entity.shape.type,
            });
          }
        }
      });
    }
  }

  // Win condition validation
  if (levelData.winCondition) {
    if (!levelData.winCondition.type) {
      errors.push({
        field: 'winCondition.type',
        message: 'Missing required field "type"',
      });
    } else if (!['collision', 'position', 'timer'].includes(levelData.winCondition.type)) {
      errors.push({
        field: 'winCondition.type',
        message: 'Invalid win condition type',
        value: levelData.winCondition.type,
      });
    }
  }

  // Solution validation
  if (levelData.solution) {
    if (!levelData.solution.starThresholds) {
      errors.push({
        field: 'solution.starThresholds',
        message: 'Missing required field "starThresholds"',
      });
    } else if (!Array.isArray(levelData.solution.starThresholds) || levelData.solution.starThresholds.length !== 2) {
      errors.push({
        field: 'solution.starThresholds',
        message: 'Field "starThresholds" must be an array of 2 numbers',
        value: levelData.solution.starThresholds,
      });
    }

    if (!levelData.solution.hint) {
      errors.push({
        field: 'solution.hint',
        message: 'Missing required field "hint"',
      });
    }

    if (!levelData.solution.exampleCommands) {
      errors.push({
        field: 'solution.exampleCommands',
        message: 'Missing required field "exampleCommands"',
      });
    } else if (!Array.isArray(levelData.solution.exampleCommands)) {
      errors.push({
        field: 'solution.exampleCommands',
        message: 'Field "exampleCommands" must be an array',
        value: levelData.solution.exampleCommands,
      });
    }
  }

  return {
    valid: errors.length === 0,
    errors,
    warnings,
  };
}

async function main() {
  console.log('🔍 Validating level files...\n');

  const levelsDir = path.join(__dirname, '..', 'public', 'levels');

  if (!fs.existsSync(levelsDir)) {
    console.error(`❌ Levels directory not found: ${levelsDir}`);
    process.exit(1);
  }

  const files = fs.readdirSync(levelsDir)
    .filter(file => file.endsWith('.json'))
    .sort();

  if (files.length === 0) {
    console.error('❌ No level files found in', levelsDir);
    process.exit(1);
  }

  console.log(`Found ${files.length} level file(s)\n`);

  let totalErrors = 0;
  let totalWarnings = 0;
  const results: Array<{ filename: string; result: ValidationResult }> = [];

  for (const file of files) {
    const filepath = path.join(levelsDir, file);
    const content = fs.readFileSync(filepath, 'utf-8');

    try {
      const levelData = JSON.parse(content);
      const result = validateLevel(levelData, file);
      results.push({ filename: file, result });

      if (result.valid) {
        console.log(`✅ ${file} - Level ${levelData.id}: "${levelData.title}"`);
      } else {
        console.log(`❌ ${file} - INVALID`);
        result.errors.forEach(err => {
          console.log(`   • ${err.field}: ${err.message}`);
          if (err.value !== undefined) {
            console.log(`     Value: ${JSON.stringify(err.value)}`);
          }
        });
        totalErrors += result.errors.length;
      }

      if (result.warnings.length > 0) {
        result.warnings.forEach(warning => {
          console.log(`   ⚠️  ${warning}`);
        });
        totalWarnings += result.warnings.length;
      }
    } catch (error) {
      console.log(`❌ ${file} - JSON PARSE ERROR`);
      console.log(`   ${error}`);
      totalErrors++;
    }
  }

  // Summary
  console.log('\n' + '═'.repeat(60));
  console.log('📊 Validation Summary');
  console.log('═'.repeat(60));

  const validCount = results.filter(r => r.result.valid).length;
  const invalidCount = results.length - validCount;

  console.log(`Total files:   ${files.length}`);
  console.log(`Valid:         ${validCount} ✅`);
  console.log(`Invalid:       ${invalidCount} ❌`);
  console.log(`Total errors:  ${totalErrors}`);
  console.log(`Total warnings: ${totalWarnings}`);

  if (invalidCount > 0) {
    console.log('\n❌ Validation failed! Fix the errors above.');
    process.exit(1);
  } else {
    console.log('\n✅ All levels are valid!');
    process.exit(0);
  }
}

main().catch(error => {
  console.error('Fatal error:', error);
  process.exit(1);
});
