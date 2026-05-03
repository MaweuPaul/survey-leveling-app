import React, { useState } from 'react';
import { registerInstrument, INSTRUMENT_TYPES } from '@/services/intruments';
import { useToast } from '@/Hooks/use-toast';
import { Loader2 } from 'lucide-react';

const AddInstrumentForm = ({ onSuccess, onClose }) => {
  const { toast } = useToast();
  const [saving, setSaving] = useState(false);
  const [fieldErrors, setFieldErrors] = useState({});

  // Auto-fill company from logged-in user session
  const getCompany = () => {
    try {
      const u = JSON.parse(sessionStorage.getItem('user') || '{}');
      return u.company || '';
    } catch { return ''; }
  };

  const [form, setForm] = useState({
    type: 'AUTO_LEVEL',
    manufacturer: '',
    model: '',
    serialNumber: '',
    status: 'ACTIVE',
    company: getCompany(),
  });

  const update = (field, value) => {
    setFieldErrors((p) => { const e = { ...p }; delete e[field]; return e; });
    setForm((p) => ({ ...p, [field]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFieldErrors({});

    if (!form.manufacturer.trim() || !form.model.trim() || !form.serialNumber.trim()) {
      toast({ title: 'Required fields missing', variant: 'destructive' });
      return;
    }
    try {
      setSaving(true);
      const newInstrument = await registerInstrument(form);
      onSuccess(newInstrument);
    } catch (err) {
      // Show per-field errors if the server returned them
      if (err.errors && Array.isArray(err.errors)) {
        const mapped = {};
        err.errors.forEach(({ field, message }) => { mapped[field] = message; });
        setFieldErrors(mapped);
        toast({ title: 'Please fix the highlighted fields', variant: 'destructive' });
      } else {
        toast({
          title: 'Failed to add instrument',
          description: err.message || 'Please try again.',
          variant: 'destructive',
        });
      }
    } finally {
      setSaving(false);
    }
  };

  const inputCls = (field) =>
    `w-full border rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-yellow-400 focus:border-transparent ${
      fieldErrors[field] ? 'border-red-400 bg-red-50' : 'border-gray-300'
    }`;

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Type *</label>
        <select value={form.type} onChange={(e) => update('type', e.target.value)} className={inputCls('type')}>
          {INSTRUMENT_TYPES.map((t) => (
            <option key={t.value} value={t.value}>{t.label}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-2 gap-3">
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Manufacturer *</label>
          <input value={form.manufacturer} onChange={(e) => update('manufacturer', e.target.value)} placeholder="e.g. Leica" className={inputCls('manufacturer')} />
          {fieldErrors.manufacturer && <p className="text-xs text-red-500 mt-1">{fieldErrors.manufacturer}</p>}
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Model *</label>
          <input value={form.model} onChange={(e) => update('model', e.target.value)} placeholder="e.g. NA720" className={inputCls('model')} />
          {fieldErrors.model && <p className="text-xs text-red-500 mt-1">{fieldErrors.model}</p>}
        </div>
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Serial Number *</label>
        <input value={form.serialNumber} onChange={(e) => update('serialNumber', e.target.value)} placeholder="e.g. SN-123456" className={inputCls('serialNumber')} />
        {fieldErrors.serialNumber && <p className="text-xs text-red-500 mt-1">{fieldErrors.serialNumber}</p>}
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Company</label>
        <input value={form.company} onChange={(e) => update('company', e.target.value)} placeholder="Your company name" className={inputCls('company')} />
        {fieldErrors.company && <p className="text-xs text-red-500 mt-1">{fieldErrors.company}</p>}
      </div>

      <div className="flex gap-3 pt-2">
        <button type="submit" disabled={saving}
          className="flex-1 flex items-center justify-center gap-2 bg-yellow-500 hover:bg-yellow-600 text-white font-medium py-2 rounded-lg transition-colors text-sm">
          {saving && <Loader2 size={14} className="animate-spin" />}
          {saving ? 'Saving...' : 'Add Instrument'}
        </button>
        <button type="button" onClick={onClose}
          className="px-4 py-2 border border-gray-300 rounded-lg text-sm text-gray-600 hover:bg-gray-50 transition-colors">
          Cancel
        </button>
      </div>
    </form>
  );
};

export default AddInstrumentForm;
