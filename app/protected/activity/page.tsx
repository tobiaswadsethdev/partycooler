import type { Metadata } from 'next'
import { getCurrentUser } from '@/lib/data/session'
import { getMyTransactions, getRecentTransactions } from '@/lib/data/transactions'
import { getContributionMatrix, getDailyTotals, getMyContributions, getPeriodTotals } from '@/lib/data/insights'
import { ActivitySummaryCards } from '@/components/activity/ActivitySummaryCards'
import { ActivityChart } from '@/components/activity/ActivityChart'
import { TransactionsTable } from '@/components/activity/TransactionsTable'
import { UserProductMatrix } from '@/components/activity/UserProductMatrix'
import { UserProductSummaryTable } from '@/components/activity/UserProductSummaryTable'
import { RecordButton } from '@/components/record/RecordButton'
import { PageHeader } from '@/components/shared/PageHeader'
import {
  TabCount,
  Tabs,
  TabsContent,
  UnderlineTabsList,
  UnderlineTabsTrigger,
} from '@/components/shared/UnderlineTabs'

export const metadata: Metadata = { title: 'Activity' }

export default async function ActivityPage() {
  const [user, periods, chart, recent, mine, myContributions, matrix] = await Promise.all([
    getCurrentUser(),
    getPeriodTotals(),
    getDailyTotals(30),
    getRecentTransactions(100),
    getMyTransactions(100),
    getMyContributions(),
    getContributionMatrix(),
  ])

  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow="Activity"
        title="History & insights"
        description="Every stock movement, your personal history and how the team uses the fridge."
        actions={<RecordButton variant="outline" />}
      />

      <ActivitySummaryCards totals={periods} />

      <ActivityChart data={chart} />

      <Tabs defaultValue="all" className="gap-5">
        <UnderlineTabsList>
          <UnderlineTabsTrigger value="all">
            All activity <TabCount>{recent.length}</TabCount>
          </UnderlineTabsTrigger>
          <UnderlineTabsTrigger value="mine">
            My transactions <TabCount>{mine.length}</TabCount>
          </UnderlineTabsTrigger>
          <UnderlineTabsTrigger value="summary">My summary</UnderlineTabsTrigger>
          <UnderlineTabsTrigger value="team">
            Team <TabCount>{matrix.contributors.length}</TabCount>
          </UnderlineTabsTrigger>
        </UnderlineTabsList>

        <TabsContent value="all">
          <TransactionsTable transactions={recent} currentUserId={user?.id} />
        </TabsContent>
        <TabsContent value="mine">
          <TransactionsTable
            transactions={mine}
            currentUserId={user?.id}
            showAttribution={false}
            emptyDescription="Everything you record will show up here."
          />
        </TabsContent>
        <TabsContent value="summary">
          <UserProductSummaryTable summaries={myContributions} />
        </TabsContent>
        <TabsContent value="team" className="space-y-3">
          <p className="text-sm text-muted-foreground">
            Net stock movement (stocked in − taken) per contributor and product. Pant-paid restocks count towards
            Pant; adjustments are excluded.
          </p>
          <UserProductMatrix data={matrix} />
        </TabsContent>
      </Tabs>
    </div>
  )
}
