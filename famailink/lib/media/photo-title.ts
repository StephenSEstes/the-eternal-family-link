// Camera uploads historically use the filename as the label. Keep the original
// metadata for downloads and date inference, but never use it as a photo title.
export function photoTitle(label?:string|null,fileName?:string|null){
  const value=label?.trim()||"";
  if(value.toLowerCase()===fileName?.trim().toLowerCase())return "";
  if(/\.(?:jpe?g|heic|heif|png|gif|webp|avif|tiff?|bmp|dng)$/i.test(value))return "";
  return value;
}
