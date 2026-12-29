/** Yields each line of a streamed response as soon as it is complete. */
export async function* readLines(stream: ReadableStream<Uint8Array>) {
  const reader = stream.pipeThrough(new TextDecoderStream() as never).getReader();
  let rest = '';

  while (true) {
    const {value, done} = (await reader.read()) as {value?: string; done: boolean};
    const lines = (rest + (value ?? '')).split('\n');

    rest = lines.pop()!;

    for (const line of lines) if (line) yield line;

    if (done) {
      if (rest) yield rest;

      return;
    }
  }
}
