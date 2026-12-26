import React, { useMemo, useState, useEffect } from 'react';
import {
  Search,
  Download,
  Upload,
  ExternalLink,
  Copy,
  Mail,
  UserPlus,
  Edit3,
  X
} from 'lucide-react';
import type { LinkedInContact, CandidateProfile } from '../../types';
import { INDIA_MNCS, NIFTY_500_COMPANIES } from '../../data/publicRepoData';
import { parseContactsFromArrayBuffer } from '../../utils/excelSync';

interface LinkedInCrmViewProps {
  contacts: LinkedInContact[];
  profile: CandidateProfile;
  onAddContact: (c: LinkedInContact) => Promise<void>;
  onUpdateContact: (c: LinkedInContact) => Promise<void>;
  onBulkImport: (list: LinkedInContact[]) => Promise<void>;
  onExportXlsx: () => void;
  onNotify: (msg: string, tone?: 'ok' | 'warn' | 'err') => void;
}

export const LinkedInCrmView: React.FC<LinkedInCrmViewProps> = ({
  contacts,
  profile,
  onAddContact,
  onUpdateContact,
  onBulkImport,
  onExportXlsx,
  onNotify
}) => {
  const [universe, setUniverse] = useState<'all' | 'mnc' | 'nifty500' | 'other'>('all');
  const [companySearch, setCompanySearch] = useState('');
  const [selectedCompany, setSelectedCompany] = useState('GitLab');
  const [manualCompany, setManualCompany] = useState('');

  const [newName, setNewName] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newRole, setNewRole] = useState('');
  const [newJobLink, setNewJobLink] = useState('');
  const [newMutuals, setNewMutuals] = useState('');

  const [tableSearch, setTableSearch] = useState('');
  const [tableCompany, setTableCompany] = useState('ALL');
  const [drawerContact, setDrawerContact] = useState<LinkedInContact | null>(null);

  const directoryCompanies = useMemo(() => {
    let list: string[] = [];
    if (universe === 'mnc') list = [...INDIA_MNCS];
    else if (universe === 'nifty500') list = [...NIFTY_500_COMPANIES];
    else if (universe === 'other') list = [];
    else list = Array.from(new Set([...INDIA_MNCS, ...NIFTY_500_COMPANIES])).sort();
    const q = companySearch.trim().toLowerCase();
    return q ? list.filter((c) => c.toLowerCase().includes(q)) : list;
  }, [universe, companySearch]);

  const activeCompany =
    universe === 'other' || selectedCompany === '__OTHER__'
      ? manualCompany.trim() || 'Target Company'
      : directoryCompanies.includes(selectedCompany)
        ? selectedCompany
        : directoryCompanies[0] || selectedCompany;

  useEffect(() => {
    if (!drawerContact) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerContact(null);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [drawerContact]);

  const filteredContacts = useMemo(() => {
    const q = tableSearch.trim().toLowerCase();
    return contacts.filter((c) => {
      if (tableCompany !== 'ALL' && c.company !== tableCompany) return false;
      if (!q) return true;
      return `${c.company} ${c.name} ${c.title} ${c.role} ${c.response}`.toLowerCase().includes(q);
    });
  }, [contacts, tableSearch, tableCompany]);

  const uniqueContactCompanies = useMemo(
    () => Array.from(new Set(contacts.map((c) => c.company))).sort(),
    [contacts]
  );

  const handleAdd = async () => {
    if (!newName.trim()) {
      onNotify('Enter Employee Name to add a contact.', 'warn');
      return;
    }
    const first = newName.trim().split(/\s+/)[0];
    const cleanRole = newRole.trim() || 'Senior Leadership Role';
    const contact: LinkedInContact = {
      id: `li-${Date.now()}`,
      company: activeCompany,
      name: newName.trim(),
      title: newTitle.trim() || 'Hiring Leader',
      location: 'India / Remote',
      mutuals: Number(newMutuals) || 0,
      status: 'Top Shortlist',
      role: cleanRole,
      asked: 'No',
      msgA: `Hi ${first} — noticed your work at ${activeCompany}. Quick gut-check: are teams leaning faster into AI workflow automation or core growth plays right now?`,
      msgB: `Thanks ${first}! Role: ${cleanRole} | Email: ${profile.email}${newJobLink.trim() ? ` | Link: ${newJobLink.trim()}` : ''}`,
      email: profile.email,
      jobLink: newJobLink.trim(),
      profileUrl: '',
      response: ''
    };
    await onAddContact(contact);
    setNewName('');
    setNewTitle('');
    setNewRole('');
    setNewJobLink('');
    setNewMutuals('');
    onNotify(`Added ${contact.name} (${contact.company}) to CRM.`, 'ok');
  };

  const handleImport = async (file?: File) => {
    if (!file) return;
    const buf = await file.arrayBuffer();
    const list = parseContactsFromArrayBuffer(buf);
    if (list.length === 0) {
      onNotify('No valid rows found. Use the standardized 14-column schema.', 'err');
      return;
    }
    await onBulkImport(list);
    onNotify(`Imported ${list.length} contacts from ${file.name}.`, 'ok');
  };

  const copyText = (text: string, label: string) => {
    navigator.clipboard?.writeText(text);
    onNotify(`${label} copied.`, 'ok');
  };

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:flex-row lg:items-center dark:border-slate-800 dark:bg-slate-900">
        <div>
          <h1 className="text-xl font-extrabold text-[#0f2a4a] dark:text-white">
            LinkedIn Outreach CRM (14-Column Schema)
          </h1>
          <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
            Nifty 500 + Global MNCs + Manual Typing · Official LinkedIn search launchers (zero scraping/botting) · Bi-directional SheetJS sync.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 shrink-0">
          <button
            type="button"
            onClick={onExportXlsx}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#0d9488] px-3.5 py-2 text-xs font-bold text-white hover:bg-[#0f766e]"
          >
            <Download className="h-3.5 w-3.5" /> Export 14-Col .xlsx
          </button>
          <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-300 bg-white px-3.5 py-2 text-xs font-bold text-[#0f2a4a] hover:border-[#0d9488] dark:border-slate-700 dark:bg-slate-800 dark:text-white">
            <Upload className="h-3.5 w-3.5" /> Import .xlsx / .csv
            <input
              type="file"
              accept=".xlsx,.xls,.csv"
              className="hidden"
              onChange={(e) => {
                handleImport(e.target.files?.[0]);
                e.target.value = '';
              }}
            />
          </label>
        </div>
      </section>

      {/* Discovery & Quick-Add */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-5 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#0f2a4a] dark:text-white">
            <Search className="h-4 w-4 text-[#0d9488]" /> 1. Pick Company &amp; Launch Official LinkedIn Search
          </h2>
          <select
            aria-label="Company Universe"
            value={universe}
            onChange={(e) => setUniverse(e.target.value as 'all' | 'mnc' | 'nifty500' | 'other')}
            className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          >
            <option value="all">All (Nifty 500 + Global MNCs in India)</option>
            <option value="mnc">Global MNCs Operating in India</option>
            <option value="nifty500">Nifty 500 Companies</option>
            <option value="other">Others (Manual Typing)</option>
          </select>

          {universe !== 'other' && (
            <>
              <input
                aria-label="Filter company list"
                value={companySearch}
                onChange={(e) => setCompanySearch(e.target.value)}
                placeholder="Filter e.g. Infosys, Google, Reliance..."
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              />
              <select
                aria-label="Select Company"
                value={selectedCompany}
                onChange={(e) => setSelectedCompany(e.target.value)}
                className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-900 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
              >
                {directoryCompanies.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
                <option value="__OTHER__">+ Others (Type Manually)</option>
              </select>
            </>
          )}

          {(universe === 'other' || selectedCompany === '__OTHER__') && (
            <input
              aria-label="Manual company name"
              value={manualCompany}
              onChange={(e) => setManualCompany(e.target.value)}
              placeholder="Type custom startup or global employer..."
              className="w-full rounded-xl border border-amber-400 bg-white px-3 py-2 text-xs text-slate-900 dark:bg-slate-950 dark:text-white"
            />
          )}

          <div className="grid grid-cols-2 gap-2 pt-1">
            <a
              href={`https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(activeCompany)}&network=%5B%22F%22%5D`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1 rounded-xl bg-[#0f2a4a] px-2.5 py-2 text-[11px] font-bold text-white hover:bg-[#1a3f6b]"
            >
              1st-Degree <ExternalLink className="h-3 w-3" />
            </a>
            <a
              href={`https://www.linkedin.com/search/results/people/?keywords=${encodeURIComponent(activeCompany + ' Director OR VP')}&network=%5B%22S%22%5D`}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1 rounded-xl border border-[#0f2a4a] px-2.5 py-2 text-[11px] font-bold text-[#0f2a4a] hover:bg-slate-50 dark:border-slate-600 dark:text-white dark:hover:bg-slate-800"
            >
              2nd-Degree Leaders <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          <a
            href={`https://www.linkedin.com/jobs/search/?keywords=${encodeURIComponent(activeCompany)}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex w-full items-center justify-center gap-1 rounded-xl border border-slate-300 bg-slate-50 px-3 py-2 text-[11px] font-semibold text-slate-700 hover:border-[#0d9488] dark:border-slate-700 dark:bg-slate-950 dark:text-slate-300"
          >
            Find Active Roles at {activeCompany} <ExternalLink className="h-3 w-3" />
          </a>
        </section>

        <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm lg:col-span-7 dark:border-slate-800 dark:bg-slate-900">
          <h2 className="flex items-center gap-2 text-sm font-extrabold text-[#0f2a4a] dark:text-white">
            <UserPlus className="h-4 w-4 text-[#0d9488]" /> 2. Quick-Add Contact &amp; Auto-Draft Message A/B
          </h2>
          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <input aria-label="Employee Name" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Employee Name *" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white" />
            <input aria-label="Title or Headline" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} placeholder="Title / Headline" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white" />
            <input aria-label="Target Role and Job ID" value={newRole} onChange={(e) => setNewRole(e.target.value)} placeholder="Target Role & Job ID" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white" />
            <input aria-label="Job Link" value={newJobLink} onChange={(e) => setNewJobLink(e.target.value)} placeholder="Job Link URL (optional)" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white" />
            <input aria-label="Mutual Connections" type="number" min={0} value={newMutuals} onChange={(e) => setNewMutuals(e.target.value)} placeholder="Mutual Connections count" className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs dark:border-slate-700 dark:bg-slate-950 dark:text-white" />
            <button
              type="button"
              onClick={handleAdd}
              className="rounded-lg bg-[#0d9488] px-4 py-2 text-xs font-bold text-white hover:bg-[#0f766e]"
            >
              + Add to {activeCompany}
            </button>
          </div>
        </section>
      </div>

      {/* Filter Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter contacts by company"
            value={tableCompany}
            onChange={(e) => setTableCompany(e.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold dark:border-slate-700 dark:bg-slate-950 dark:text-white"
          >
            <option value="ALL">All Companies ({contacts.length})</option>
            {uniqueContactCompanies.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>
        <input
          aria-label="Search contacts"
          value={tableSearch}
          onChange={(e) => setTableSearch(e.target.value)}
          placeholder="Search name, role, Job ID, response..."
          className="w-full rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs sm:w-72 dark:border-slate-700 dark:bg-slate-950 dark:text-white"
        />
      </div>

      {/* Desktop Sticky Table (>= 1024px) */}
      <div className="hidden overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:block dark:border-slate-800 dark:bg-slate-900">
        <div className="custom-scroll max-h-[560px] overflow-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="sticky top-0 z-10 border-b border-slate-200 bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-600 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-400">
              <tr>
                <th className="px-4 py-3">Company &amp; Employee</th>
                <th className="px-4 py-3">Target Role &amp; Job ID</th>
                <th className="px-4 py-3">Asked?</th>
                <th className="px-4 py-3">Quick Actions (Msg A/B)</th>
                <th className="px-4 py-3">Response</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
              {filteredContacts.map((c) => (
                <tr key={c.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/40">
                  <td className="px-4 py-3 align-top">
                    <div className="flex items-center gap-1.5">
                      <span className="rounded bg-[#0f2a4a]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#0f2a4a] dark:bg-teal-950 dark:text-teal-300">
                        {c.company}
                      </span>
                      <span className="rounded border border-slate-200 px-1.5 py-0.5 text-[10px] font-semibold text-slate-600 dark:border-slate-700 dark:text-slate-300">
                        {c.status}
                      </span>
                    </div>
                    <div className="mt-1 font-bold text-[#0f2a4a] dark:text-white">{c.name}</div>
                    <div className="text-[11px] text-slate-500">{c.title}</div>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <div className="font-medium text-slate-800 dark:text-slate-200">{c.role}</div>
                    <a
                      href={c.profileUrl || `https://www.google.com/search?q=${encodeURIComponent(`site:linkedin.com/in "${c.name}" "${c.company}"`)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1 inline-flex items-center gap-1 text-[11px] font-semibold text-[#0d9488] hover:underline"
                    >
                      Find /in/ Profile <ExternalLink className="h-3 w-3" />
                    </a>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <button
                      type="button"
                      aria-label={`Toggle Asked for Reference for ${c.name}`}
                      onClick={() =>
                        onUpdateContact({ ...c, asked: c.asked === 'Yes' ? 'No' : 'Yes' })
                      }
                      className={`rounded-full px-3 py-1 text-[11px] font-bold transition ${
                        c.asked === 'Yes'
                          ? 'bg-emerald-100 text-emerald-900 border border-emerald-300 dark:bg-emerald-950 dark:text-emerald-300 dark:border-emerald-800'
                          : 'bg-slate-100 text-slate-700 border border-slate-300 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700'
                      }`}
                    >
                      {c.asked}
                    </button>
                  </td>
                  <td className="px-4 py-3 align-top">
                    <div className="flex flex-wrap gap-1.5">
                      <button
                        type="button"
                        onClick={() => copyText(c.msgA, `Message A (${c.name})`)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0f2a4a] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#1a3f6b]"
                      >
                        <Copy className="h-3 w-3" /> Msg A
                      </button>
                      <button
                        type="button"
                        onClick={() => copyText(c.msgB, `Message B (${c.name})`)}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#0d9488] px-2.5 py-1 text-[11px] font-bold text-white hover:bg-[#0f766e]"
                      >
                        <Copy className="h-3 w-3" /> Msg B
                      </button>
                      <a
                        href={`https://mail.google.com/mail/?view=cm&fs=1&su=${encodeURIComponent(`Referral: ${c.role}`)}&body=${encodeURIComponent(c.msgB)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:border-[#0d9488] dark:border-slate-700 dark:text-slate-200"
                      >
                        <Mail className="h-3 w-3" /> Gmail
                      </a>
                      <button
                        type="button"
                        onClick={() => setDrawerContact(c)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 px-2 py-1 text-[11px] font-semibold text-slate-700 hover:border-[#0d9488] dark:border-slate-700 dark:text-slate-200"
                      >
                        <Edit3 className="h-3 w-3" /> Edit
                      </button>
                    </div>
                  </td>
                  <td className="px-4 py-3 align-top text-[11px] text-slate-600 dark:text-slate-300">
                    {c.response || '—'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile / Tablet Expandable Cards (< 1024px) */}
      <div className="space-y-3 lg:hidden">
        {filteredContacts.map((c) => (
          <article
            key={c.id}
            className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <span className="rounded bg-[#0f2a4a]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#0f2a4a] dark:bg-teal-950 dark:text-teal-300">
                  {c.company}
                </span>
                <h3 className="mt-1 text-sm font-bold text-[#0f2a4a] dark:text-white">{c.name}</h3>
                <p className="text-[11px] text-slate-500">{c.role}</p>
              </div>
              <button
                type="button"
                onClick={() => onUpdateContact({ ...c, asked: c.asked === 'Yes' ? 'No' : 'Yes' })}
                className={`rounded-full px-2.5 py-1 text-[10px] font-bold ${
                  c.asked === 'Yes'
                    ? 'bg-emerald-100 text-emerald-900'
                    : 'bg-slate-100 text-slate-700'
                }`}
              >
                Asked: {c.asked}
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              <button type="button" onClick={() => copyText(c.msgA, 'Msg A')} className="rounded-lg bg-[#0f2a4a] px-2.5 py-1.5 text-[11px] font-bold text-white">Copy Msg A</button>
              <button type="button" onClick={() => copyText(c.msgB, 'Msg B')} className="rounded-lg bg-[#0d9488] px-2.5 py-1.5 text-[11px] font-bold text-white">Copy Msg B</button>
              <button type="button" onClick={() => setDrawerContact(c)} className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-[11px] font-semibold">Edit</button>
            </div>
          </article>
        ))}
      </div>

      {/* Slide-Over Edit Drawer */}
      {drawerContact && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Edit LinkedIn contact messages"
        >
          <div className="flex h-full w-full max-w-md flex-col bg-white p-5 shadow-2xl dark:bg-slate-950">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
              <div>
                <h2 className="text-base font-extrabold text-[#0f2a4a] dark:text-white">{drawerContact.name}</h2>
                <p className="text-xs text-slate-500">{drawerContact.company}</p>
              </div>
              <button type="button" onClick={() => setDrawerContact(null)} aria-label="Close drawer" className="rounded-lg p-1.5 hover:bg-slate-100 dark:hover:bg-slate-800">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="custom-scroll flex-1 space-y-3 overflow-y-auto py-4 text-xs">
              <label className="block font-bold">
                LinkedIn /in/ Profile URL
                <input
                  value={drawerContact.profileUrl}
                  onChange={(e) => setDrawerContact({ ...drawerContact, profileUrl: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 p-2 font-mono-code text-[11px] dark:border-slate-700 dark:bg-slate-900"
                />
              </label>
              <label className="block font-bold">
                Message A (Peer Opener)
                <textarea
                  rows={4}
                  value={drawerContact.msgA}
                  onChange={(e) => setDrawerContact({ ...drawerContact, msgA: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 p-2 dark:border-slate-700 dark:bg-slate-900"
                />
              </label>
              <label className="block font-bold">
                Message B (Referral Kit with Job ID)
                <textarea
                  rows={4}
                  value={drawerContact.msgB}
                  onChange={(e) => setDrawerContact({ ...drawerContact, msgB: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 p-2 dark:border-slate-700 dark:bg-slate-900"
                />
              </label>
              <label className="block font-bold">
                Response / Notes
                <textarea
                  rows={2}
                  value={drawerContact.response}
                  onChange={(e) => setDrawerContact({ ...drawerContact, response: e.target.value })}
                  className="mt-1 w-full rounded-lg border border-slate-300 p-2 dark:border-slate-700 dark:bg-slate-900"
                />
              </label>
            </div>
            <button
              type="button"
              onClick={async () => {
                await onUpdateContact(drawerContact);
                setDrawerContact(null);
                onNotify('Contact updated.', 'ok');
              }}
              className="rounded-xl bg-[#0d9488] py-2.5 text-xs font-bold text-white hover:bg-[#0f766e]"
            >
              Save Changes
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
