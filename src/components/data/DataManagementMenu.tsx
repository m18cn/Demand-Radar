import { useRef, useState, type ChangeEvent } from 'react'
import { Database, Download, Upload } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog'
import { useRequirementStore } from '@/store/requirementStore'
import { exportDataToJson, parseImportedData } from '@/lib/dataTransfer'
import type { Evidence } from '@/types/evidence'
import type { Requirement } from '@/types/requirement'

interface PendingImport {
  requirements: Requirement[]
  evidences: Evidence[]
  warnings: string[]
}

export function DataManagementMenu() {
  const requirements = useRequirementStore((s) => s.requirements)
  const evidences = useRequirementStore((s) => s.evidences)
  const replaceAll = useRequirementStore((s) => s.replaceAll)

  const [pendingImport, setPendingImport] = useState<PendingImport | null>(null)
  const [error, setError] = useState<string | null>(null)
  const fileRef = useRef<HTMLInputElement>(null)

  const handleFile = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = ''
    if (!file) return
    const text = await file.text()
    const result = parseImportedData(text)
    if (!result.ok) {
      setError(result.error)
      return
    }
    setPendingImport({
      requirements: result.requirements,
      evidences: result.evidences,
      warnings: result.warnings,
    })
  }

  const confirmImport = async () => {
    if (!pendingImport) return
    await replaceAll(pendingImport.requirements, pendingImport.evidences)
    setPendingImport(null)
  }

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="sm">
            <Database />
            <span className="hidden md:inline">数据</span>
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-44">
          <DropdownMenuLabel>数据管理</DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuItem
            onClick={() => exportDataToJson(requirements, evidences)}
          >
            <Download />
            导出 JSON
          </DropdownMenuItem>
          <DropdownMenuItem onClick={() => fileRef.current?.click()}>
            <Upload />
            导入 JSON
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      <input
        ref={fileRef}
        type="file"
        accept="application/json,.json"
        className="hidden"
        onChange={(event) => void handleFile(event)}
      />

      <AlertDialog
        open={pendingImport !== null}
        onOpenChange={(open) => {
          if (!open) setPendingImport(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>导入数据</AlertDialogTitle>
            <AlertDialogDescription>
              将用导入文件替换当前 {requirements.length} 条需求与{' '}
              {evidences.length} 条证据（文件包含{' '}
              {pendingImport?.requirements.length ?? 0} 条需求、{' '}
              {pendingImport?.evidences.length ?? 0} 条证据）。此操作无法撤销。
            </AlertDialogDescription>
            {pendingImport && pendingImport.warnings.length > 0 && (
              <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
                {pendingImport.warnings.map((warning) => (
                  <li key={warning}>{warning}</li>
                ))}
              </ul>
            )}
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>取消</AlertDialogCancel>
            <AlertDialogAction onClick={() => void confirmImport()}>
              确认
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={error !== null}
        onOpenChange={(open) => {
          if (!open) setError(null)
        }}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>导入失败</AlertDialogTitle>
            <AlertDialogDescription>{error}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>知道了</AlertDialogCancel>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  )
}
