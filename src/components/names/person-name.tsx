/**
 * A name that somebody typed. It cannot change the direction of the text around it,
 * stacked accents cannot cover other lines, and very wide characters cannot fill the
 * page.
 */
export function PersonName({ children }: { children: string }) {
  return (
    <bdi className="inline-block max-h-[6lh] max-w-full overflow-clip align-bottom font-medium wrap-anywhere text-text">
      {children}
    </bdi>
  );
}
