/** Labels on the models are drawn with the font of the site, and a worker has to load it itself. */
export async function loadWorkerFonts() {
  if (!self.fonts) return;
  const files = { 400: 'regular', 500: 'medium', 600: 'semibold', 700: 'bold' };
  await Promise.allSettled(
    Object.entries(files).map(async ([weight, name]) => {
      const source = `url(/fonts/jetbrains-mono-${name}.woff2)`;
      self.fonts.add(await new FontFace('JetBrains Mono', source, { weight }).load());
    }),
  );
}
