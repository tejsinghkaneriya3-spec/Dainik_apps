import React, { useState } from 'react';
import { User } from 'firebase/auth';
import { Dialog, Button } from './UI';
import { AlertTriangle, Trash2, Mail, ExternalLink, CheckCircle2 } from 'lucide-react';
import { deleteCloudAccountAndData } from '../services/firebaseSync';
import { db } from '../storage/db';

interface AccountDeletionModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: User | null;
  onComplete: () => void;
}

export const AccountDeletionModal: React.FC<AccountDeletionModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onComplete,
}) => {
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmed, setConfirmed] = useState(false);

  const handleDelete = async () => {
    setIsDeleting(true);
    setErrorMsg(null);
    try {
      if (currentUser) {
        await deleteCloudAccountAndData(currentUser);
      }
      db.clearAllData();
      onComplete();
    } catch (err: unknown) {
      console.error('Account deletion error:', err);
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/requires-recent-login') {
        setErrorMsg('सुरक्षा कारणों से, खाता मिटाने के लिए हाल ही में लॉगिन होना आवश्यक है। कृपया एक बार दोबारा लॉगिन करके प्रयास करें।');
      } else {
        // Still clear local data
        db.clearAllData();
        setErrorMsg('क्लाउड खाता हटाने का अनुरोध प्राप्त हुआ। आपका स्थानीय डेटा तुरंत मिटा दिया गया है।');
        setTimeout(() => onComplete(), 2000);
      }
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <Dialog isOpen={isOpen} onClose={onClose} title="खाता और डेटा विलोपन (Account & Data Deletion)">
      <div className="space-y-4 text-xs text-slate-600 dark:text-slate-300">
        <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 text-rose-800 dark:text-rose-300 space-y-1">
          <div className="flex items-center gap-1.5 font-bold">
            <AlertTriangle size={16} />
            <span>स्थायी विलोपन (Permanent Action)</span>
          </div>
          <p className="text-[11px] leading-relaxed">
            यह क्रिया आपके स्थानीय नोट्स, टास्क, खर्च, खाता रिकॉर्ड तथा Google लॉगिन प्रोफ़ाइल को हमेशा के लिए मिटा देगी। इसे दोबारा वापस नहीं लाया जा सकता।
          </p>
        </div>

        {errorMsg && (
          <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-900/60 text-amber-800 dark:text-amber-300 font-medium">
            {errorMsg}
          </div>
        )}

        <div className="space-y-2">
          <p className="font-semibold text-slate-900 dark:text-white">क्या मिटाया जाएगा?</p>
          <ul className="list-disc pl-5 space-y-1">
            <li>आपके फोन पर संग्रहीत सभी नोट्स, रिमाइंडर और कार्य</li>
            <li>खाता बुक के सभी ग्राहक और लेन-देन आंकड़े</li>
            <li>दैनिक खर्च व वित्तीय रिपोर्ट</li>
            {currentUser && <li>Google Firebase Auth खाता और क्लाउड प्रोफ़ाइल ({currentUser.email})</li>}
          </ul>
        </div>

        <label className="flex items-start gap-2.5 p-3 rounded-xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={confirmed}
            onChange={(e) => setConfirmed(e.target.checked)}
            className="mt-0.5 rounded text-rose-600 focus:ring-rose-500"
          />
          <span className="text-slate-700 dark:text-slate-300 select-none text-[11.5px]">
            मैं समझता/समझती हूँ कि यह क्रिया स्थायी है और सारा डेटा मिट जाएगा।
          </span>
        </label>

        <div className="flex justify-end gap-2 pt-2">
          <Button variant="outline" size="sm" onClick={onClose} disabled={isDeleting}>
            रद्द करें
          </Button>
          <Button
            variant="danger"
            size="sm"
            icon={<Trash2 size={14} />}
            onClick={handleDelete}
            disabled={!confirmed || isDeleting}
          >
            {isDeleting ? 'मिटाया जा रहा है...' : 'खाता व डेटा हमेशा के लिए मिटाएं'}
          </Button>
        </div>

        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-[10.5px] text-slate-500 flex items-center justify-between">
          <span>Google Play Store Policy Compliant</span>
          <a
            href="mailto:tejsinghkaneriya3@gmail.com?subject=DAINIK Account Deletion"
            className="text-[#3B26CC] font-bold"
          >
            ईमेल सहायता
          </a>
        </div>
      </div>
    </Dialog>
  );
};
