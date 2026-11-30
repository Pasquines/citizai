import { expect, it } from "vitest"
import { resolveArticleSource } from "./article-source"

it("replaces Google Alert redirects with the real publisher", () => {
  expect(resolveArticleSource("https://www.google.com/url?rct=j&sa=t&url=https://www.elnuevodia.com/noticias/x&ct=ga", "Google Alert - Puerto Rico"))
    .toEqual({ url: "https://www.elnuevodia.com/noticias/x", source: "elnuevodia.com" })
  expect(resolveArticleSource("https://pasquines.us/story", "Pasquines")).toEqual({ url: "https://pasquines.us/story", source: "Pasquines" })
})
