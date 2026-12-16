import { useState } from 'react';
import {
  ArrowUpRight,
  ShieldCheck,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/src/app/AuthContext';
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
    holderName: 'SPOTZA Metro Parkings Pvt Ltd',
    maskedNumber: 'ICICI Bank •••• 9920',
    isDefault: true,
  },
];

export function BusinessEarningsPage() {
  const navigate = useNavigate();
  const { isLiveBackend } = useAuth();

  const [accounts] = useState<BusinessPayoutAccount[]>(() => [...BUSINESS_ACCOUNTS]);
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
  const [withdrawAmount, setWithdrawAmount] = useState('24500');
  const [feedback, setFeedback] = useState<string | null>(null);

  const totalGmv = 142000;
  const commissionDeducted = 11360;
  const netEarnings = 130640;
  const availableBalance = 24500;
  const pendingSettlement = 12000;

  const handleWithdraw = () => {
    const amt = Number(withdrawAmount);
    if (!Number.isFinite(amt) || amt <= 0 || amt > availableBalance) return;
    setIsWithdrawModalOpen(false);
    setFeedback(`Business payout request of ${formatCurrency(amt)} sent to ${accounts[0]?.maskedNumber}.`);
  };

  return (
    <Container maxWidth="xl" className="space-y-8 py-6 sm:py-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--spotza-border-subtle)] pb-6">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="success">Business Partner Portfolio</Badge>
            <Badge variant="info" showIcon={false}>
              {isLiveBackend ? 'Live Commercial Ledger' : 'Demo Commercial Accounts'}
            </Badge>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--spotza-deep-forest)] sm:text-3xl">
            Business Earnings &amp; Multi-Property Payouts
          </h1>
          <p className="text-xs text-[var(--spotza-text-secondary)] sm:text-sm">
            Consolidated revenue across all registered commercial parking assets in Delhi NCR.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            leftIcon={<ArrowUpRight className="h-4 w-4" />}
            onClick={() => setIsWithdrawModalOpen(true)}
          >
            Withdraw Commercial Balance
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(BUSINESS_ROUTES.DASHBOARD)}
          >
            Back to Business Dashboard
          </Button>
        </div>
      </header>

      {feedback && (
        <Alert variant="success" title="Commercial Payout Triggered">
          {feedback}
        </Alert>
      )}

      {/* Portfolio Overview */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card padding="md" className="border-[var(--spotza-emerald)]/30">
          <p className="text-xs font-bold text-[var(--spotza-text-secondary)]">Available Commercial Balance</p>
          <p className="mt-1 text-2xl font-extrabold text-[var(--spotza-deep-forest)]">
            {formatCurrency(availableBalance)}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--spotza-secondary-green)]">Ready for instant settlement</p>
        </Card>

        <Card padding="md">
          <p className="text-xs font-bold text-[var(--spotza-text-secondary)]">Consolidated Net Earnings</p>
          <p className="mt-1 text-2xl font-extrabold text-[var(--spotza-deep-forest)]">
            {formatCurrency(netEarnings)}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--spotza-text-secondary)]">Across 4 commercial hubs</p>
        </Card>

        <Card padding="md">
          <p className="text-xs font-bold text-[var(--spotza-text-secondary)]">Pending Settlements</p>
          <p className="mt-1 text-2xl font-extrabold text-[var(--spotza-deep-forest)]">
            {formatCurrency(pendingSettlement)}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--spotza-text-secondary)]">Clearing via NEFT / RTGS</p>
        </Card>

        <Card padding="md">
          <p className="text-xs font-bold text-[var(--spotza-text-secondary)]">Total Gross GMV</p>
          <p className="mt-1 text-2xl font-extrabold text-[var(--spotza-deep-forest)]">
            {formatCurrency(totalGmv)}
          </p>
          <p className="mt-0.5 text-[11px] text-[var(--spotza-secondary-green)]">Commission deducted: {formatCurrency(commissionDeducted)}</p>
        </Card>
      </div>

      {/* Verified Corporate Payout Account */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-[var(--spotza-deep-forest)]">
          Corporate Bank Account
        </h2>
        <div className="grid gap-4 sm:grid-cols-2">
          {accounts.map((acc) => (
            <Card key={acc.id} padding="md">
              <div className="flex items-start justify-between">
                <div>
                  <Badge variant="success" showIcon={false}>Corporate Verified</Badge>
                  <p className="mt-2 text-base font-bold text-[var(--spotza-deep-forest)]">{acc.holderName}</p>
                  <p className="font-mono text-xs text-[var(--spotza-text-secondary)]">{acc.maskedNumber}</p>
                </div>
                <ShieldCheck className="h-5 w-5 text-[var(--spotza-emerald)]" />
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* Withdrawal Modal */}
      <Modal
        isOpen={isWithdrawModalOpen}
        onClose={() => setIsWithdrawModalOpen(false)}
        title="Withdraw Commercial Balance"
        description={`Available balance: ${formatCurrency(availableBalance)}`}
        footer={
          <Button variant="primary" size="sm" onClick={handleWithdraw}>
            Initiate Corporate Transfer
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[var(--spotza-deep-forest)]">
              Withdrawal Amount (INR)
            </label>
            <input
              type="number"
              max={availableBalance}
              value={withdrawAmount}
              onChange={(e) => setWithdrawAmount(e.target.value)}
              className="w-full rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] px-3 py-2 text-xs font-extrabold tabular-nums text-[var(--spotza-deep-forest)] focus:border-[var(--spotza-emerald)] focus:outline-none"
            />
          </div>
          <p className="text-xs text-[var(--spotza-text-secondary)]">
            Transferred directly to corporate account ({accounts[0]?.maskedNumber}).
          </p>
        </div>
      </Modal>
    </Container>
  );
}
