export function isValidWebsiteUrl(raw: string): boolean {
  const value = raw.trim();
  if (!value) return false;
  // Accept both https://example.com (or http://) and www.example.com independently
  const httpsPattern = /^https?:\/\/[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+(:\d+)?(\/.*)?$/i;
  const wwwPattern = /^www\.[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+(:\d+)?(\/.*)?$/i;
  return httpsPattern.test(value) || wwwPattern.test(value);
}

export function isAllowedLogoFile(file: File): boolean {
  const name = file.name.toLowerCase();
  const validExt = name.endsWith('.png') || name.endsWith('.jpg') || name.endsWith('.jpeg');
  const validMime = file.type === 'image/png' || file.type === 'image/jpeg' || file.type === '';
  return validExt && validMime;
}

export function isAllowedDeckFile(file: File): boolean {
  const name = file.name.toLowerCase();
  return name.endsWith('.pdf') || name.endsWith('.ppt') || name.endsWith('.pptx');
}
