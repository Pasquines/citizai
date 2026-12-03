import { describe, expect, it } from "vitest"
import { assembleComment } from "./CommentWizard"

describe("comment wizard", () => {
  it("arranges only the reader's answers", () => {
    const text = assembleComment({ title: "Water Quality Standards", kind: "Proposed Rule", stance: "changes", role: "parent", place: "Cabo Rojo, Puerto Rico", impact: "Our school uses well water.", ask: "Require testing every month." })
    expect(text).toBe("Re: Water Quality Standards\n\nI am a parent in Cabo Rojo, Puerto Rico. I would support this proposed rule with changes.\n\nOur school uses well water.\n\nRequire testing every month.\n\nThank you for considering my comment.")
  })

  it("skips empty parts and writes in Spanish", () => {
    const text = assembleComment({ title: "Aviso", stance: "oppose", role: "other", impact: "Me afecta.", ask: "" }, "es")
    expect(text).toBe("Re: Aviso\n\nMe opongo a esta medida.\n\nMe afecta.\n\nGracias por considerar mi comentario.")
  })
})
