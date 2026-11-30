import { useState } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { useMutation } from "@tanstack/react-query"
import { apiRequest } from "@/lib/queryClient"
import { Loader2, Receipt, DollarSign } from "lucide-react"
import { useToast } from "@/hooks/use-toast"

interface TaxLine {
  category: string
  amount: number
  percentage: number
  description: string
}

export default function CivicTaxpayerReceipt() {
  const [income, setIncome] = useState("")
  const [taxPaid, setTaxPaid] = useState("")
  const [receipt, setReceipt] = useState<TaxLine[] | null>(null)
  const { toast } = useToast()

  const mutation = useMutation({
    mutationFn: async () => {
      const res = await apiRequest("POST", "/api/civic/taxpayer-receipt", {
        income: parseFloat(income),
        federalTax: parseFloat(taxPaid),
      })
      return res.json()
    },
    onSuccess: (data) => setReceipt(data.lines || []),
    onError: () => toast({ title: "Could not generate receipt", variant: "destructive" }),
  })

  const totalPaid = parseFloat(taxPaid) || 0

  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2 text-base">
          <Receipt className="h-5 w-5 text-green-600 dark:text-green-400" />
          Taxpayer receipt
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs text-muted-foreground">
          See how your federal taxes are spent across government programs.
        </p>
        <div className="grid grid-cols-2 gap-2">
          <div className="space-y-1">
            <p className="text-xs font-medium">Annual income ($)</p>
            <Input
              type="number"
              placeholder="e.g. 65000"
              value={income}
              onChange={e => setIncome(e.target.value)}
              className="text-sm"
            />
          </div>
          <div className="space-y-1">
            <p className="text-xs font-medium">Federal taxes paid ($)</p>
            <Input
              type="number"
              placeholder="e.g. 9000"
              value={taxPaid}
              onChange={e => setTaxPaid(e.target.value)}
              className="text-sm"
            />
          </div>
        </div>
        <Button
          onClick={() => mutation.mutate()}
          disabled={!income || !taxPaid || mutation.isPending}
          className="w-full"
        >
          {mutation.isPending ? <><Loader2 className="h-4 w-4 animate-spin mr-2" />Calculating...</> : "Show my receipt"}
        </Button>

        {receipt && (
          <div className="space-y-2 pt-1">
            <div className="flex items-center justify-between mb-2">
              <p className="text-sm font-semibold">Where your ${totalPaid.toLocaleString()} went</p>
            </div>
            {receipt.map((line, i) => (
              <div key={i} className="space-y-0.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-3.5 w-3.5 text-muted-foreground shrink-0" />
                    <span className="text-sm">{line.category}</span>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-xs text-muted-foreground">{line.percentage}%</span>
                    <span className="text-sm font-medium">${line.amount.toLocaleString(undefined, { maximumFractionDigits: 0 })}</span>
                  </div>
                </div>
                <div className="h-1 rounded-full bg-muted">
                  <div
                    className="h-1 rounded-full bg-secondary dark:bg-blue-400 transition-all"
                    style={{ width: `${line.percentage}%` }}
                  />
                </div>
                <p className="text-xs text-muted-foreground pl-5">{line.description}</p>
              </div>
            ))}
            <p className="text-xs text-muted-foreground pt-1">Based on FY2025 federal budget allocations. Approximate only.</p>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
