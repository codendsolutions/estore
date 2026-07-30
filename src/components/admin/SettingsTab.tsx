import { useState, useEffect, FormEvent } from 'react';
import { SiteSettings, Announcement } from '../../types';
import { Plus, Trash2, ArrowUp, ArrowDown, Save } from 'lucide-react';

export default function SettingsTab() {
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);

  const fetchSettings = async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/settings');
      if (res.ok) setSettings(await res.json());
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setSaved(false);
    try {
      const res = await fetch('/api/settings', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(settings),
      });
      if (res.ok) {
        setSettings(await res.json());
        setSaved(true);
        setTimeout(() => setSaved(false), 2500);
      }
    } finally {
      setSaving(false);
    }
  };

  const updateField = <K extends keyof SiteSettings>(key: K, value: SiteSettings[K]) => {
    setSettings((s) => (s ? { ...s, [key]: value } : s));
  };

  const updateSocial = (key: 'instagram' | 'facebook' | 'tiktok', value: string) => {
    setSettings((s) => (s ? { ...s, socials: { ...s.socials, [key]: value } } : s));
  };

  const addAnnouncement = () => {
    setSettings((s) => (s ? { ...s, announcements: [...s.announcements, { id: `ann-${Date.now()}`, text: '' }] } : s));
  };

  const updateAnnouncement = (idx: number, patch: Partial<Announcement>) => {
    setSettings((s) => (s ? { ...s, announcements: s.announcements.map((a, i) => (i === idx ? { ...a, ...patch } : a)) } : s));
  };

  const removeAnnouncement = (idx: number) => {
    setSettings((s) => (s ? { ...s, announcements: s.announcements.filter((_, i) => i !== idx) } : s));
  };

  const moveAnnouncement = (idx: number, dir: -1 | 1) => {
    setSettings((s) => {
      if (!s) return s;
      const list = [...s.announcements];
      const target = idx + dir;
      if (target < 0 || target >= list.length) return s;
      [list[idx], list[target]] = [list[target], list[idx]];
      return { ...s, announcements: list };
    });
  };

  if (loading) return <p className="text-stone-500 text-xs">Loading settings...</p>;
  if (!settings) return <p className="text-rose-400 text-xs">Failed to load site settings.</p>;

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-4xl">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-bold text-stone-200 uppercase tracking-wider">Site Settings</h3>
        <button
          type="submit"
          disabled={saving}
          className="bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold px-5 py-2 rounded-xl text-xs flex items-center gap-1.5 disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Saving...' : saved ? 'Saved!' : 'Save Changes'}</span>
        </button>
      </div>

      {/* Branding */}
      <div className="bg-stone-900 border border-stone-800 rounded-2xl p-5 space-y-3">
        <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider">Branding</h4>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block text-stone-400 mb-1">Brand Name</label>
            <input value={settings.brandName} onChange={(e) => updateField('brandName', e.target.value)}
              className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-white" />
          </div>
          <div>
            <label className="block text-stone-400 mb-1">Tagline</label>
            <input value={settings.tagline} onChange={(e) => updateField('tagline', e.target.value)}
              className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-stone-200" />
          </div>
        </div>
      </div>

      {/* Contact */}
      <div className="bg-stone-900 border border-stone-800 rounded-2xl p-5 space-y-3">
        <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider">Contact Details</h4>
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <label className="block text-stone-400 mb-1">Support Email</label>
            <input value={settings.supportEmail} onChange={(e) => updateField('supportEmail', e.target.value)}
              className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-stone-200 font-mono" />
          </div>
          <div>
            <label className="block text-stone-400 mb-1">WhatsApp</label>
            <input value={settings.whatsapp} onChange={(e) => updateField('whatsapp', e.target.value)}
              className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-stone-200" />
          </div>
          <div>
            <label className="block text-stone-400 mb-1">Phone (Primary)</label>
            <input value={settings.phonePrimary} onChange={(e) => updateField('phonePrimary', e.target.value)}
              className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-stone-200" />
          </div>
          <div>
            <label className="block text-stone-400 mb-1">Phone (Secondary)</label>
            <input value={settings.phoneSecondary} onChange={(e) => updateField('phoneSecondary', e.target.value)}
              className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-stone-200" />
          </div>
          <div>
            <label className="block text-stone-400 mb-1">Address Line 1</label>
            <input value={settings.addressLine1} onChange={(e) => updateField('addressLine1', e.target.value)}
              className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-stone-200" />
          </div>
          <div>
            <label className="block text-stone-400 mb-1">Address Line 2</label>
            <input value={settings.addressLine2} onChange={(e) => updateField('addressLine2', e.target.value)}
              className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-stone-200" />
          </div>
          <div className="col-span-2">
            <label className="block text-stone-400 mb-1">Business Hours</label>
            <input value={settings.businessHours} onChange={(e) => updateField('businessHours', e.target.value)}
              className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-stone-200" />
          </div>
        </div>
      </div>

      {/* Socials */}
      <div className="bg-stone-900 border border-stone-800 rounded-2xl p-5 space-y-3">
        <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider">Social Links (Optional)</h4>
        <div className="grid grid-cols-3 gap-3 text-xs">
          <input value={settings.socials.instagram || ''} onChange={(e) => updateSocial('instagram', e.target.value)} placeholder="Instagram URL"
            className="bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-stone-200" />
          <input value={settings.socials.facebook || ''} onChange={(e) => updateSocial('facebook', e.target.value)} placeholder="Facebook URL"
            className="bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-stone-200" />
          <input value={settings.socials.tiktok || ''} onChange={(e) => updateSocial('tiktok', e.target.value)} placeholder="TikTok URL"
            className="bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-stone-200" />
        </div>
      </div>

      {/* Commerce */}
      <div className="bg-stone-900 border border-stone-800 rounded-2xl p-5 space-y-3">
        <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider">Commerce</h4>
        <div className="text-xs max-w-xs">
          <label className="block text-stone-400 mb-1">Free Shipping Threshold (Rs.)</label>
          <input type="number" value={settings.freeShippingThreshold} onChange={(e) => updateField('freeShippingThreshold', Number(e.target.value))}
            className="w-full bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-amber-400 font-bold" />
        </div>
      </div>

      {/* Announcements */}
      <div className="bg-stone-900 border border-stone-800 rounded-2xl p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-bold text-amber-400 uppercase tracking-wider">Announcement Ticker</h4>
          <button type="button" onClick={addAnnouncement} className="text-amber-400 hover:text-amber-300 flex items-center gap-1 text-xs font-semibold">
            <Plus className="w-3.5 h-3.5" /> Add Line
          </button>
        </div>
        <div className="space-y-2">
          {settings.announcements.map((a, idx) => (
            <div key={a.id} className="flex items-center gap-2 text-xs">
              <div className="flex flex-col">
                <button type="button" onClick={() => moveAnnouncement(idx, -1)} disabled={idx === 0} className="text-stone-500 hover:text-amber-400 disabled:opacity-30">
                  <ArrowUp className="w-3.5 h-3.5" />
                </button>
                <button type="button" onClick={() => moveAnnouncement(idx, 1)} disabled={idx === settings.announcements.length - 1} className="text-stone-500 hover:text-amber-400 disabled:opacity-30">
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>
              <input value={a.text} onChange={(e) => updateAnnouncement(idx, { text: e.target.value })} placeholder="Announcement text"
                className="flex-1 bg-stone-950 border border-stone-800 rounded-xl px-3 py-2 text-stone-200" />
              <button type="button" onClick={() => removeAnnouncement(idx)} className="text-stone-500 hover:text-rose-400">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          ))}
        </div>
      </div>
    </form>
  );
}
