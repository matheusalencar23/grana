// Reads options in the "--name=value" format.

export function readOption(args: string[], name: string): string | undefined {
  const prefix = `--${name}=`;
  const arg = args.find((text) => text.startsWith(prefix));
  return arg?.slice(prefix.length);
}

export function hasUnknownOption(args: string[], knownNames: string[]): boolean {
  return args.some((arg) => !knownNames.some((name) => arg.startsWith(`--${name}=`)));
}
