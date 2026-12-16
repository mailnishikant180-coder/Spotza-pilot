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
import { OWNER_ROUTES } from '@/src/constants/routes';
import { formatCurrency } from '@/src/pages/driver/utils/parkingFilters';

interface PayoutAccountItem {
  id: string;
  accountType: 'bank_account' | 'upi_id';
  holderName: string;
  maskedNumber: string;
  bankName?: string;
  isDefault: boolean;
}

interface PayoutTransactionItem {
  id: string;
  referenceId: string;
  amount: number;
  destination: string;
  requestDate: string;
  completionDate?: string;
  status: 'Successful' | 'Processing' | 'Requested' | 'Failed';
}

const INITIAL_ACCOUNTS: readonly PayoutAccountItem[] = [
  {
    id: 'acc-1',
    accountType: 'bank_account',
    holderName: 'Nishikant Sharma',
    maskedNumber: 'HDFC Bank •••• 4589',
    bankName: 'HDFC Bank',
    isDefault: true,
  },
  {
    id: 'acc-2',
    accountType: 'upi_id',
    holderName: 'Nishikant Sharma',
    maskedNumber: 'nishikant@okaxis',
    isDefault: false,
  },
];

const INITIAL_PAYOUTS: readonly PayoutTransactionItem[] = [
  {
    id: 'pay-101',
    referenceId: 'PO-2026-8941',
    amount: 14200,
    destination: 'HDFC Bank •••• 4589',
    requestDate: '2026-12-10',
    completionDate: '2026-12-11',
    status: 'Successful',
  },
  {
    id: 'pay-102',
    referenceId: 'PO-2026-7720',
    amount: 9850,
    destination: 'nishikant@okaxis',
    requestDate: '2026-12-01',
    completionDate: '2026-12-02',
    status: 'Successful',
  },
];

export function OwnerEarningsPage() {
  const navigate = useNavigate();
  const { isLiveBackend } = useAuth();

  const [accounts, setAccounts] = useState<PayoutAccountItem[]>(() => [...INITIAL_ACCOUNTS]);
  const [payouts, setPayouts] = useState<PayoutTransactionItem[]>(() => [...INITIAL_PAYOUTS]);
  const [isAddAccountModalOpen, setIsAddAccountModalOpen] = useState(false);
  const [isWithdrawModalOpen, setIsWithdrawModalOpen] = useState(false);
  const [newAccHolder, setNewAccHolder] = useState('');
  const [newAccNum, setNewAccNum] = useState('');
  const [withdrawAmount, setWithdrawAmount] = useState('8450');
  const [feedbackMessage, setFeedbackMessage] = useState<string | null>(null);

  // Financial summary totals
  const netOwnerEarnings = 35328;
  const availableBalance = 8450;
  const pendingSettlement = 2300;
  const cashCollectedAtFacility = 1800;
  const cashCommissionDue = 144;

  const handleAddAccount = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAccHolder.trim() || !newAccNum.trim()) return;

    const created: PayoutAccountItem = {
      id: `acc-${Date.now()}`,
      accountType: newAccNum.includes('@') ? 'upi_id' : 'bank_account',
      holderName: newAccHolder.trim(),
      maskedNumber: newAccNum.trim(),
      isDefault: accounts.length === 0,
    };

    setAccounts((prev) => [...prev, created]);
    setNewAccHolder('');
    setNewAccNum('');
    setIsAddAccountModalOpen(false);
    setFeedbackMessage('Payout destination account successfully verified and added.');
  };

  const handleRequestWithdrawal = () => {
    const amt = Number(withdrawAmount);
    if (!Number.isFinite(amt) || amt <= 0 || amt > availableBalance) return;

    const defaultAcc = accounts.find((a) => a.isDefault) ?? accounts[0];
    const newPayout: PayoutTransactionItem = {
      id: `pay-${Date.now()}`,
      referenceId: `PO-2026-${Math.floor(1000 + Math.random() * 9000)}`,
      amount: amt,
      destination: defaultAcc ? defaultAcc.maskedNumber : 'Default Bank Account',
      requestDate: new Date().toISOString().split('T')[0],
      status: 'Processing',
    };

    setPayouts((prev) => [newPayout, ...prev]);
    setIsWithdrawModalOpen(false);
    setFeedbackMessage(`Withdrawal request of ${formatCurrency(amt)} submitted to payout gateway.`);
  };

  return (
    <Container maxWidth="xl" className="space-y-8 py-6 sm:py-8">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--spotza-border-subtle)] pb-6">
        <div className="space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <Badge variant="success">Parking Owner / Host</Badge>
            <Badge variant="info" showIcon={false}>
              {isLiveBackend ? 'Live Supabase Ledger' : 'Demo Mode Accounts'}
            </Badge>
          </div>
          <h1 className="text-2xl font-extrabold tracking-tight text-[var(--spotza-deep-forest)] sm:text-3xl">
            My Earnings &amp; Payouts
          </h1>
          <p className="text-xs text-[var(--spotza-text-secondary)] sm:text-sm">
            Manage your gross revenue, SPOTZA commission deductions, verified bank payouts, and cash collections.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="primary"
            size="sm"
            leftIcon={<ArrowUpRight className="h-4 w-4" />}
            onClick={() => setIsWithdrawModalOpen(true)}
          >
            Withdraw Earnings
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => navigate(OWNER_ROUTES.DASHBOARD)}
          >
            Back to Dashboard
          </Button>
        </div>
      </header>

      {feedbackMessage && (
        <Alert variant="success" title="Financial Action Completed">
          {feedbackMessage}
        </Alert>
      )}

      {/* A. Earnings Overview Cards */}
      <section aria-label="Earnings overview" className="space-y-4">
        <h2 className="text-lg font-bold text-[var(--spotza-deep-forest)]">
          Earnings &amp; Settlement Overview
        </h2>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Card padding="md" className="border-[var(--spotza-emerald)]/30">
            <p className="text-xs font-bold text-[var(--spotza-text-secondary)]">Available Payout Balance</p>
            <p className="mt-1 text-2xl font-extrabold text-[var(--spotza-deep-forest)]">
              {formatCurrency(availableBalance)}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--spotza-secondary-green)]">Ready for instant withdrawal</p>
          </Card>

          <Card padding="md" className="border-[var(--spotza-border-subtle)]">
            <p className="text-xs font-bold text-[var(--spotza-text-secondary)]">Net Owner Earnings</p>
            <p className="mt-1 text-2xl font-extrabold text-[var(--spotza-deep-forest)]">
              {formatCurrency(netOwnerEarnings)}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--spotza-text-secondary)]">After 8% SPOTZA commission</p>
          </Card>

          <Card padding="md" className="border-[var(--spotza-border-subtle)]">
            <p className="text-xs font-bold text-[var(--spotza-text-secondary)]">Pending Settlements</p>
            <p className="mt-1 text-2xl font-extrabold text-[var(--spotza-deep-forest)]">
              {formatCurrency(pendingSettlement)}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--spotza-text-secondary)]">Clearing in 24-48 hours</p>
          </Card>

          <Card padding="md" className="border-[var(--spotza-border-subtle)]">
            <p className="text-xs font-bold text-[var(--spotza-text-secondary)]">Cash Collected at Facility</p>
            <p className="mt-1 text-2xl font-extrabold text-[var(--spotza-deep-forest)]">
              {formatCurrency(cashCollectedAtFacility)}
            </p>
            <p className="mt-0.5 text-[11px] text-[var(--spotza-secondary-green)]">Commission due: {formatCurrency(cashCommissionDue)}</p>
          </Card>
        </div>
      </section>

      {/* B. Payout Account Management */}
      <section aria-label="Payout accounts" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-[var(--spotza-deep-forest)]">
            Verified Payout Destinations
          </h2>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<ArrowUpRight className="h-4 w-4" />}
            onClick={() => setIsAddAccountModalOpen(true)}
          >
            Add Bank / UPI Account
          </Button>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          {accounts.map((acc) => (
            <Card key={acc.id} padding="md" className="border-[var(--spotza-border-subtle)]">
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <Badge variant={acc.isDefault ? 'success' : 'default'} showIcon={false}>
                      {acc.isDefault ? 'Default Payout Account' : 'Verified Account'}
                    </Badge>
                    <Badge variant="info" showIcon={false}>
                      {acc.accountType === 'bank_account' ? 'Bank' : 'UPI'}
                    </Badge>
                  </div>
                  <p className="text-base font-bold text-[var(--spotza-deep-forest)]">
                    {acc.holderName}
                  </p>
                  <p className="font-mono text-xs text-[var(--spotza-text-secondary)]">
                    {acc.maskedNumber}
                  </p>
                </div>
                <ShieldCheck className="h-5 w-5 text-[var(--spotza-emerald)] shrink-0" />
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* D. Payout History */}
      <section aria-label="Payout history" className="space-y-4">
        <h2 className="text-lg font-bold text-[var(--spotza-deep-forest)]">
          Payout Transaction Ledger
        </h2>

        <Card padding="none">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-[var(--spotza-text-primary)]">
              <thead className="border-b border-[var(--spotza-border-subtle)] bg-[var(--spotza-warm-white)] font-bold text-[var(--spotza-deep-forest)]">
                <tr>
                  <th className="px-6 py-3.5">Reference ID</th>
                  <th className="px-6 py-3.5">Destination</th>
                  <th className="px-6 py-3.5">Request Date</th>
                  <th className="px-6 py-3.5">Amount</th>
                  <th className="px-6 py-3.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--spotza-border-subtle)]">
                {payouts.map((p) => (
                  <tr key={p.id} className="hover:bg-[var(--spotza-warm-white)]/50">
                    <td className="px-6 py-4 font-mono font-bold text-[var(--spotza-deep-forest)]">
                      {p.referenceId}
                    </td>
                    <td className="px-6 py-4 text-[var(--spotza-text-secondary)]">
                      {p.destination}
                    </td>
                    <td className="px-6 py-4 text-[var(--spotza-text-secondary)]">
                      {p.requestDate}
                    </td>
                    <td className="px-6 py-4 font-extrabold tabular-nums text-[var(--spotza-deep-forest)]">
                      {formatCurrency(p.amount)}
                    </td>
                    <td className="px-6 py-4">
                      <Badge
                        variant={p.status === 'Successful' ? 'success' : p.status === 'Processing' ? 'warning' : 'default'}
                        showIcon={false}
                      >
                        {p.status}
                      </Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      </section>

      {/* Add Account Modal */}
      <Modal
        isOpen={isAddAccountModalOpen}
        onClose={() => setIsAddAccountModalOpen(false)}
        title="Add Payout Account"
        description="Connect a verified bank account or UPI VPA for automated earnings settlements."
        footer={
          <Button variant="primary" size="sm" onClick={handleAddAccount}>
            Verify &amp; Save Account
          </Button>
        }
      >
        <form onSubmit={handleAddAccount} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[var(--spotza-deep-forest)]">
              Account Holder Full Name
            </label>
            <input
              type="text"
              placeholder="e.g. Nishikant Sharma"
              value={newAccHolder}
              onChange={(e) => setNewAccHolder(e.target.value)}
              className="w-full rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] px-3 py-2 text-xs font-medium text-[var(--spotza-text-primary)] focus:border-[var(--spotza-emerald)] focus:outline-none"
            />
          </div>
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-[var(--spotza-deep-forest)]">
              Bank Account Number or UPI ID
            </label>
            <input
              type="text"
              placeholder="e.g. 123456789012 or user@okhdfcbank"
              value={newAccNum}
              onChange={(e) => setNewAccNum(e.target.value)}
              className="w-full rounded-xl border border-[var(--spotza-border-subtle)] bg-[var(--spotza-white)] px-3 py-2 text-xs font-medium text-[var(--spotza-text-primary)] focus:border-[var(--spotza-emerald)] focus:outline-none"
            />
          </div>
        </form>
      </Modal>

      {/* Withdraw Modal */}
      <Modal
        isOpen={isWithdrawModalOpen}
        onClose={() => setIsWithdrawModalOpen(false)}
        title="Withdraw Available Earnings"
        description={`Available settled balance: ${formatCurrency(availableBalance)}`}
        footer={
          <Button variant="primary" size="sm" onClick={handleRequestWithdrawal}>
            Confirm Withdrawal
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
            Funds will be transferred to your default verified account ({accounts[0]?.maskedNumber}) within 24 hours.
          </p>
        </div>
      </Modal>
    </Container>
  );
}
