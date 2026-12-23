// Reads options in the "--name=value" format.

export function readOption(args, name) {
  const prefix = `--${name}=`;
  const arg = args.find((text) => text.startsWith(prefix));
  return arg?.slice(prefix.length);
}

export function hasUnknownOption(args, knowNames) {
  return args.some((arg) => !knowNames.some((name) => arg.startsWith(`--${name}=`)));
}