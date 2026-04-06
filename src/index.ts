#!/usr/bin/env node

import { Command } from 'commander';
import { summarize } from './summarize.js';
import { fetchContent } from './fetcher.js';
import { readStdin } from './stdin.js';
import chalk from 'chalk';

const program = new Command();

program
  .name('briefly')
  .description('Summarize any content using AI')
  .version('1.0.0')
  .argument('[source]', 'URL, file path, or omit for stdin')
  .option('-d, --detail <level>', 'detail level: short, medium, long', 'medium')
  .option('-f, --format <type>', 'output format: prose, bullets, technical', 'prose')
  .option('-m, --model <model>', 'Claude model to use', 'claude-sonnet-4-20250514')
  .option('--no-stream', 'disable streaming output')
  .action(async (source: string | undefined, options) => {
    try {
      const content = source
        ? await fetchContent(source)
        : await readStdin();

      if (!content.trim()) {
        console.error(chalk.red('Error: No content provided. Pass a URL, file path, or pipe via stdin.'));
        process.exit(1);
      }

      await summarize(content, {
        detail: options.detail as 'short' | 'medium' | 'long',
        format: options.format as 'prose' | 'bullets' | 'technical',
        model: options.model,
        stream: options.stream,
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(chalk.red(`Error: ${message}`));
      process.exit(1);
    }
  });

program.parse();
