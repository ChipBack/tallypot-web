/**
 * A name that somebody typed. It cannot change the direction of the text around it,
 * and stacked accents cannot cover other lines.
 */
export function PersonName({ children }: { children: string }) {
  return (
    <bdi className="inline-block max-w-full overflow-clip align-bottom font-medium wrap-anywhere text-text">
      {children}
    </bdi>
  );
}
