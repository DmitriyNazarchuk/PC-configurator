// The same format lib/share-build.js reads: base64url of the JSON list of part ids.
function encodeParts(ids) {
  return btoa(JSON.stringify(ids)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

/** Address that opens the builder with these parts already chosen. */
export function builderLink(ids) {
  return `/builder#build=BL-${encodeParts(ids.map(String))}`;
}
