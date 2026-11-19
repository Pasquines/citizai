import { parse } from "parse5";

export type HtmlNode = any;
export const document = (html: string): HtmlNode => parse(html);
export const children = (node: HtmlNode): HtmlNode[] => node.childNodes ?? [];
export function nodes(node: HtmlNode, tag?: string): HtmlNode[] {
  if (["script", "style", "template"].includes(node.tagName)) return [];
  return [node, ...children(node).flatMap(n => nodes(n))].filter(n => !tag || n.tagName === tag);
}
export function text(node: HtmlNode): string {
  if (["script", "style", "template"].includes(node.tagName)) return "";
  if (node.nodeName === "#text") return node.value ?? "";
  return children(node).map(text).join(" ").replace(/\s+/g, " ").trim();
}
export const attr = (node: HtmlNode, name: string): string => node.attrs?.find((a: any) => a.name === name)?.value ?? "";
export function parent(node: HtmlNode, tag: string): HtmlNode | undefined {
  let current = node.parentNode;
  while (current) { if (current.tagName === tag) return current; current = current.parentNode; }
}
