import { useState } from 'react';
import { ArrowUpRight, ShieldCheck } from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import {
  Alert,
  Badge,
  Button,
  Card,
  Container,
  Modal,
} from '@/src/components';
import { BUSINESS_ROUTES } from '@/src/constants/routes';
import { formatCurrency } from '@/src/pages/driver/utils/parkingFilters';

interface BusinessPayoutAccount {
  id: string;
  accountType: 'bank_account' | 'upi_id';
  holderName: string;
  maskedNumber: string;
  isDefault: boolean;
}

const BUSINESS_ACCOUNTS: readonly BusinessPayoutAccount[] = [
  {
    id: 'b-acc-1',
    accountType: 'bank_account',
    holderName: 'Sample Commercial Parking Partner',
    maskedNumber: 'ICICI Bank •••• 9920',
    isDefault: true,
  },
];

export function BusinessEarningsPage() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const dashboardRoute = pathname.startsWith(BUSINESS_ROUTES.ALIAS_DASHBOARD)
    ? BUSINESS_ROUTES.ALIAS_DASHBOARD
    : BUSINESS_ROUTES.DASHBOARD;

  const [accounts] = useState<BusinessPayoutAccount[]>(() => [
    ...BUSINESS_ACCOUNTS,
  ]);
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('24500');
  const [modalError, setModalError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);

  const totalGmv = 142000;
  const commissionDeducted = 11360;
  const netEarnings = 130640;
  const availableBalance = 24500;
  const pendingSettlement = 12000;

  const handleWithdraw = () => {
    const amt = Number(withdrawAmount);
    if (!Number.isFinite(amt) || amt <= 0) {
      setModalError('Enter a valid withdrawal amount greater than 0.');
      return;
    }
    if (amt > availableBalance) {
      setModalError(
        `Preview payout cannot exceed sample available balance (${formatCurrency(availableBalance, 'INR')}).`
      );
      return;
    }
    setModalError(null);
    setIsWithdrawModalOpen(false);
    setFeedback(
      `Preview payout request of ${formatCurrency(amt, 'INR')} recorded locally for ${accounts[0]?.maskedNumber}. Live bank transfers are not active yet.`
    );
  };

  return (
    <Container maxWidth="xl" className="space-y-8 py-6 sm:py-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--spotza-border-subtle)] pb-6">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="success">Business Partner Portfolio</Badge>
            <Badge variant="warning" showIcon={false}>
              Sample Ledger Preview
            </Badge>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--spotza-deep-forest)] sm:text-3xl">
            Business Earnings &amp; Multi-Property Payouts
          </h1>
          <p className="text-xs text-[var(--spotza-text-secondary)] sm:text-sm">
            Consolidated sample revenue overview across commercial parking
            assets.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            leftIcon={<ArrowUpRight className="h-4 w-4" />}
            onClick={() => {
              setModalError(null);
              setIsWithdrawModalOpen(true);
            }}
          >
            Preview Corporate Withdrawal
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(dashboardRoute)}
          >
            Back to Business Dashboard
          </Button>
        </div>
      </header>

      <Alert variant="info" title="Sample Financial Data (Frontend Preview)">
        Commercial GMV, provisional commission estimates, and corporate payout
        balances below are placeholder figures for UI review until database
        migrations and settlement webhooks are connected.
      </Alert>

      {feedback && (
        <Alert variant="info" title="Preview Payout Action Recorded">
          {feedback}
        </Alert>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card padding="md" className="border-[var(--spotza-emerald)]/30">
          <p className="text-xs font-bold text-[var(--spotza-text-secondary)]">
            Available Commercial Balance (Demo)
          </p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums text-[var(--spotza-deep-forest)]">
            {formatCurrency(availableBalance, 'INR')}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--spotza-secondary-green)]">
            Sample settled preview
          </p>
        </Card>

        <Card padding="md">
          <p className="text-xs font-bold text-[var(--spotza-text-secondary)]">
            Consolidated Net Earnings (Demo)
          </p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums text-[var(--spotza-deep-forest)]">
            {formatCurrency(netEarnings, 'INR')}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--spotza-text-secondary)]">
            Across 4 sample commercial hubs
          </p>
        </Card>

        <Card padding="md">
          <p className="text-xs font-bold text-[var(--spotza-text-secondary)]">
            Pending Settlements (Demo)
          </p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums text-[var(--spotza-deep-forest)]">
            {formatCurrency(pendingSettlement, 'INR')}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--spotza-text-secondary)]">
            Sample clearing window
          </p>
        </Card>

        <Card padding="md">
          <p className="text-xs font-bold text-[var(--spotza-text-secondary)]">
            Total Gross GMV (Demo)
          </p>
          <p className="mt-1 text-2xl font-extrabold tabular-nums text-[var(--spotza-deep-forest)]">
            {formatCurrency(totalGmv, 'INR')}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--spotza-secondary-green)]">
            Provisional transaction fee sample:{' '}
            {formatCurrency(commissionDeducted, 'INR')}
          </p>
        </Card>
      </div>

      <section className="space-y-4">
        <h2 className="text-lg font-bold text-[var(--spotza-deep-forest)]">
          Corporate Bank Account (Sample)
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {accounts.map((acc) => (
            <Card key={acc.id} padding="md">
              <div className="flex items-start justify-between">
                <div>
                  <Badge variant="success" showIcon={false}>
                    Sample Corporate Account
                  </Badge>
                  <p className="mt-2 text-base font-bold text-[var(--spotza-deep-forest)]">
                    {acc.holderName}
                  </p>
                  <p className="font-mono text-xs text-[var(--spotza-text-secondary)]">
                    {acc.maskedNumber}
                  </p>
                </div>
                <ShieldCheck className="h-5 w-5 text-[var(--spotza-emerald)]" />
              </div>
            </Card>
          ))}
        </div>
      </section>

      <Modal
        isOpen={isWithdrawModalOpen}
        onClose={() => setIsWithdrawModalOpen(false)}
        title="Preview Corporate Withdrawal"
        description={`Sample balance: ${formatCurrency(availableBalance, 'INR')}`}
        footer={
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsWithdrawModalOpen(false)}
            >
              Cancel
            </Button>
            <Button variant="primary" size="sm" onClick={handleWithdraw}>
              Record Preview Transfer
            </Button>
          </>
        }
      >
        <div className="space-y-4">
          {modalError && (
            <Alert variant="error" title="Validation Error">
              {modalError}
            </Alert>
          )}
          <div className="space-y-1.5">
            <label
              htmlFor="business-withdraw-amount"
              className="block text-xs font-bold text-[var(--spotza-deep-forest)]"
            >
              Withdrawal Amount (INR)
            </label>
            <input
              id="business-withdraw-amount"
              type="number"
              min={1}
              max={availableBalance}
              value={withdrawAmount}
              onChange={(e) => setWithdrawAmount(e.target.value)}
              className="w-full rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] px-3 py-2 text-xs font-extrabold tabular-nums text-[var(--spotza-deep-forest)] focus:border-[var(--spotza-emerald)] focus:outline-none"
            />
          </div>
          <p className="text-xs text-[var(--spotza-text-secondary)]">
            Simulates recording a corporate payout request for (
            {accounts[0]?.maskedNumber}) in local state only.
          </p>
        </div>
      </Modal>
    </Container>
  );
}
