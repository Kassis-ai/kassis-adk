export const KIT_VERSION_TOKEN: string;
export function readPackageVersion(manifestPath: string): string;
export function kitGroupVersion(metaUrl?: string): string;
export function isPrereleaseVersion(version: string): boolean;
export function kitDependencyRange(version?: string): string;
export function pinKitDependencies(packageJsonText: string, version?: string): string;
