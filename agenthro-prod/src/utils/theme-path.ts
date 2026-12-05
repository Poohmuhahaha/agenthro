export function themePath(slug: string): string {
	const trimmed = slug.trim();
	if (!trimmed) return "/";
	return `/${trimmed.charAt(0).toUpperCase()}${trimmed.slice(1)}`;
}
