'use client'

import { Plus } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { useRecordTransaction } from '@/components/record/RecordTransactionProvider'

interface RecordButtonProps extends Omit<React.ComponentProps<typeof Button>, 'onClick'> {
  productId?: string
  transactionType?: 'ingress' | 'egress'
}

/** Opens the global "Record transaction" dialog, optionally pre-filled. */
export function RecordButton({ productId, transactionType, children, ...props }: RecordButtonProps) {
  const { openRecord } = useRecordTransaction()
  return (
    <Button {...props} onClick={() => openRecord({ productId, type: transactionType })}>
      {children ?? (
        <>
          <Plus />
          Record transaction
        </>
      )}
    </Button>
  )
}
