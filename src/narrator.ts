import type { TextGenerationPipeline } from '@huggingface/transformers';
import { fallbackNarration, type DiscoveryInfo } from './content';

type ProgressHandler = (message: string, progress?: number) => void;

export class LocalNarrator {
  private generator: TextGenerationPipeline | null = null;
  private loading: Promise<void> | null = null;

  get ready(): boolean {
    return this.generator !== null;
  }

  async load(onProgress: ProgressHandler): Promise<void> {
    if (this.generator) return;
    if (this.loading) return this.loading;

    this.loading = (async () => {
      onProgress('Preparing local narrator');
      const { pipeline, env } = await import('@huggingface/transformers');
      env.useBrowserCache = true;
      // The library's all-pipeline overload union exceeds TypeScript's representation limit.
      const createTextGenerator = pipeline as unknown as (
        task: 'text-generation',
        model: string,
        options: Record<string, unknown>,
      ) => Promise<TextGenerationPipeline>;
      this.generator = await createTextGenerator('text-generation', 'onnx-community/gemma-3-270m-it-ONNX', {
        dtype: 'q4',
        device: 'wasm',
        progress_callback: (event: { status: string; progress?: number; file?: string }) => {
          if (event.status === 'progress' && 'progress' in event) {
            const progress = Number(event.progress ?? 0);
            onProgress(`Downloading ${'file' in event ? String(event.file) : 'model'}`, progress);
          }
        },
      });
      onProgress('Local narrator ready', 100);
    })().finally(() => {
      this.loading = null;
    });

    return this.loading;
  }

  async narrate(item: DiscoveryInfo): Promise<string> {
    if (!this.generator) return fallbackNarration(item);
    const prompt = `You are Neris, a calm deep-sea scientist aboard an ROV. In 55 words or fewer, narrate this discovery for a curious student. Be vivid, scientifically cautious, and do not use headings.\nDiscovery: ${item.name}. ${item.summary} Scientific context: ${item.fact}\nNarration:`;
    try {
      const output = await this.generator(prompt, {
        max_new_tokens: 80,
        temperature: 0.65,
        do_sample: true,
        repetition_penalty: 1.15,
        return_full_text: false,
      });
      const first = Array.isArray(output) ? output[0] : output;
      const text = first && 'generated_text' in first ? first.generated_text : '';
      return typeof text === 'string' && text.trim().length > 20 ? text.trim() : fallbackNarration(item);
    } catch {
      return fallbackNarration(item);
    }
  }

  async dispose(): Promise<void> {
    await this.generator?.dispose();
    this.generator = null;
  }
}
