export interface ResourcePost {
  kind: 'How-to' | 'Guide' | 'Article' | 'Worked example';
  title: string;
  desc: string;
  href: string;
  /** "Date · Read time", as shown under the post. */
  byline: string;
}
