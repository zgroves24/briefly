import Anthropic from '@anthropic-ai/sdk';
import chalk from 'chalk';
import ora from 'ora';

interface SummarizeOptions {
  detail: 'short' | 'medium' | 'long';
  format: 'prose' | 'bullets' | 'technical';
  model: string;
  stream: boolean;
}

const DETAIL_TOKENS: Record<string, number> = {
  short: 150,
  medium: 400,
  long: 1000,
};

const FORMAT_INSTRUCTIONS: Record<string, string> = {
  prose: 'Write a clear, flowing summary in paragraph form.',
  bullets: 'Summarize as concise bullet points. Lead each point with the key insight.',
  technical: 'Provide a technical summary: key concepts, architecture decisions, trade-offs, and implementation details.',
};

function buildPrompt(content: string, options: SummarizeOptions): string {
  const maxTokens = DETAIL_TOKENS[options.detail] ?? 400;
  return [
    `Summarize the following content in roughly ${maxTokens} words.`,
    FORMAT_INSTRUCTIONS[options.format],
    'Do not include preamble like "Here is a summary". Start directly with the content.',
    '',
    '---',
    content,
  ].join('\n');
}

export async function summarize(content: string, options: SummarizeOptions): Promise<void> {
  const client = new Anthropic();
  const prompt = buildPrompt(content, options);

  if (options.stream) {
    const spinner = ora({ text: chalk.dim('Thinking...'), spinner: 'dots' }).start();
    let firstChunk = true;

    const stream = await client.messages.stream({
      model: options.model,
      max_tokens: 2048,
      messages: [{ role: 'user', content: prompt }],
    });

    for await (const event of stream) {
      if (event.type === 'content_block_delta' && event.delta.type === 'text_delta') {
        if (firstChunk) {
          spinner.stop();
          firstChunk = false;
        }
        process.stdout.write(event.delta.text);
      }
    }

    if (!firstChunk) {
      process.stdout.write('\n');
    }
  } else {
    const spinner = ora({ text: chalk.dim('Summarizing...'), spinner: 'dots' }).start();

    const response = await client.messages.create({
      model: options.model,
      max_tokens: 2048,
      messages: [{ role: 'user', content: prompt }],
    });

    spinner.stop();

    const text = response.content
      .filter((block): block is Anthropic.TextBlock => block.type === 'text')
      .map((block) => block.text)
      .join('\n');

    console.log(text);
  }
}
