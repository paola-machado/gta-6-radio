export function joinClassNames(...names: (string | false | undefined)[]) {
  return names.filter(Boolean).join(' ');
}
