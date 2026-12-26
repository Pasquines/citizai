import { describe, expect, it } from "vitest"
import { spanishOffice } from "./office-titles"

describe("Spanish office titles", () => {
  it("translates the titles the lookup receives", () => {
    expect(spanishOffice("US Senator")).toBe("Senador(a) de EE. UU.")
    expect(spanishOffice("US Representative, 3rd District")).toBe("Representante de EE. UU., distrito 3")
    expect(spanishOffice("US Representative, At Large")).toBe("Representante de EE. UU., distrito único")
    expect(spanishOffice("US House Resident Commissioner")).toBe("Comisionado(a) Residente en Washington")
    expect(spanishOffice("US House Delegate")).toBe("Delegado(a) en la Cámara de EE. UU.")
    expect(spanishOffice("Governor of Puerto Rico")).toBe("Gobernador(a) de Puerto Rico")
    expect(spanishOffice("Governor of the United States Virgin Islands")).toBe("Gobernador(a) de las Islas Vírgenes de EE. UU.")
    expect(spanishOffice("Mayor of the District of Columbia")).toBe("Alcalde(sa) del Distrito de Columbia")
    expect(spanishOffice("Mayor-elect, takes office Jan. 2, 2027")).toBe("Alcalde(sa) electo(a); asume el 2 de enero de 2027")
  })
  it("leaves titles it doesn't know as they came", () => {
    expect(spanishOffice("Lieutenant Governor of Guam")).toBe("Lieutenant Governor of Guam")
  })
})
