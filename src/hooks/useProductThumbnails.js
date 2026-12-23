import { useEffect, useState } from 'react';

/**
 * Small rendered images of products, made from the same 3D models as the live preview.
 * Drawing starts once `enabled` is true.
 * Returns a map of product id -> image URL that fills in as thumbnails are rendered.
 */
export function useProductThumbnails(products, { size, enabled = true } = {}) {
  const [thumbnails, setThumbnails] = useState({});
  const key = products.map((product) => product.id).join('|');

  useEffect(() => {
    if (!enabled || !products.length) return undefined;
    let cancel = () => {};
    let active = true;
    import('../preview/thumbnail-client.js')
      .then(({ renderProductThumbnails }) => {
        if (!active) return;
        cancel = renderProductThumbnails(
          products,
          (id, url) => {
            if (active)
              setThumbnails((current) =>
                current[id] === url ? current : { ...current, [id]: url },
              );
          },
          { size },
        );
      })
      .catch(() => {});
    return () => {
      active = false;
      cancel();
    };
    // The id list is the identity of the product set; the array itself changes every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [enabled, key]);

  return thumbnails;
}
