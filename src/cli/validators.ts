export function required(value: string): true | string {
  return value.trim().length > 0 || "This field is required.";
}

export function isHttpUrl(value: string): true | string {
  try {
    const url = new URL(value.trim());
    return ["http:", "https:"].includes(url.protocol) || "The URL must start with http:// or https://";
  } catch {
    return "Please enter a valid URL.";
  }
}

export function isEmail(value: string): true | string {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value.trim()) || "Please enter a valid email address.";
}
