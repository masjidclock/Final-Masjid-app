import React, { useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { type RamadanManualTimetable } from '../utils/prayerLogic';
import {
  MAX_RAMADAN_CSV_BYTES,
  applyCsvPreviewToTimetable,
  buildCsvImportPreview,
  detectCsvColumnsDeterministic,
  parseRawCsvText,
  revalidateCsvPreviewRows,
  type CsvColumnMapping,
  type ParsedRawCsv,
  type RamadanCsvImportAnalysis,
} from '../utils/ramadanCsvLogic';
import {
  downloadRamadanCsvTemplateFile,
  isExactCanonicalRamadanTemplateHeaders,
  readCsvFileAsUtf8Text,
  resolveRamadanCsvAiEndpoint,
} from '../utils/ramadanCsvTransfer';

interface EditableCsvRow {
  rowId: string;
  sourceRowNumber: number;
  rawDate: string;
  rawSehri: string;
  rawIftar: string;
}

interface RamadanCsvImportSectionProps {
  timetable: RamadanManualTimetable;
  isHi: boolean;
  onApplyImportedTimetable: (
    nextTimetable: RamadanManualTimetable,
    summaryMessage: string
  ) => void;
}

export const RamadanCsvImportSection: React.FC<RamadanCsvImportSectionProps> = ({
  timetable,
  isHi,
  onApplyImportedTimetable,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [templateNotice, setTemplateNotice] = useState<string | null>(null);

  // Active preview state after CSV upload
  const [fileName, setFileName] = useState<string>('');
  const [parsedCsv, setParsedCsv] = useState<ParsedRawCsv | null>(null);
  const [mapping, setMapping] = useState<CsvColumnMapping>({
    dateCol: -1,
    sehriCol: -1,
    iftarCol: -1,
  });
  const [editableRows, setEditableRows] = useState<EditableCsvRow[]>([]);
  const [recognitionInfo, setRecognitionInfo] = useState<{
    mode: 'ai' | 'fallback';
    confidence?: string;
    message: string;
  } | null>(null);
  const [enableManualAfterImport, setEnableManualAfterImport] = useState(true);

  const analysis: RamadanCsvImportAnalysis | null = useMemo(() => {
    if (!parsedCsv) return null;
    return revalidateCsvPreviewRows(
      editableRows,
      timetable.startDate,
      timetable.totalDays
    );
  }, [parsedCsv, editableRows, timetable.startDate, timetable.totalDays]);

  const handleDownloadTemplate = () => {
    setUploadError(null);
    const result = downloadRamadanCsvTemplateFile(timetable);
    if (!result.ok) {
      setTemplateNotice(null);
      setUploadError(
        isHi
          ? 'इस डिवाइस पर CSV डाउनलोड शुरू नहीं हो सका। कृपया दोबारा प्रयास करें या मोबाइल ब्राउज़र में खोलें।'
          : 'Could not start CSV download on this device. Please try again or open in your phone browser.'
      );
      return;
    }

    const noticeText =
      result.method === 'android-native'
        ? isHi
          ? `फ़ोन के Downloads फ़ोल्डर में सेव हुआ: ${result.filename} (${timetable.totalDays} दिन)`
          : `Saved to phone Downloads: ${result.filename} (${timetable.totalDays} days)`
        : result.method === 'android-external-browser'
        ? isHi
          ? `ब्राउज़र में CSV डाउनलोड खुल रहा है: ${result.filename}`
          : `Opening CSV download in browser: ${result.filename}`
        : isHi
        ? `UTF-8 CSV टेम्पलेट डाउनलोड हुआ (${timetable.totalDays} दिन)`
        : `Downloaded UTF-8 CSV template (${timetable.totalDays} Ramadan days)`;

    setTemplateNotice(noticeText);
    window.setTimeout(() => setTemplateNotice(null), 5000);
  };

  const resetPreview = () => {
    setParsedCsv(null);
    setEditableRows([]);
    setFileName('');
    setRecognitionInfo(null);
    setUploadError(null);
  };

  const applyColumnMapping = (csv: ParsedRawCsv, nextMapping: CsvColumnMapping) => {
    setMapping(nextMapping);
    const preview = buildCsvImportPreview(
      csv,
      nextMapping,
      timetable.startDate,
      timetable.totalDays
    );
    setEditableRows(
      preview.rows.map((r) => ({
        rowId: r.rowId,
        sourceRowNumber: r.sourceRowNumber,
        rawDate: r.normalizedDate ?? r.rawDate,
        rawSehri: r.normalizedSehri ?? r.rawSehri,
        rawIftar: r.normalizedIftar ?? r.rawIftar,
      }))
    );
  };

  const handleFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadError(null);
    setTemplateNotice(null);

    if (file.size === 0) {
      if (fileInputRef.current) fileInputRef.current.value = '';
      setUploadError(
        isHi
          ? 'चुनी गई CSV फ़ाइल खाली (0 bytes) है। कृपया फ़ाइल को फ़ोन के Downloads फ़ोल्डर में सेव करके दोबारा चुनें।'
          : 'Selected CSV file is empty (0 bytes). If picked from cloud storage, download it to your phone first and try again.'
      );
      return;
    }

    if (file.size > MAX_RAMADAN_CSV_BYTES) {
      if (fileInputRef.current) fileInputRef.current.value = '';
      setUploadError(
        isHi
          ? 'CSV फ़ाइल बहुत बड़ी है (अधिकतम 256 KB)। कृपया केवल रमज़ान टाइमटेबल अपलोड करें।'
          : 'CSV file is too large (max 256 KB). Please upload a Ramadan timetable CSV.'
      );
      return;
    }

    setIsAnalyzing(true);
    try {
      const text = await readCsvFileAsUtf8Text(file);
      const parsed = parseRawCsvText(text);

      if (parsed.headers.length === 0 || parsed.rows.length === 0) {
        setUploadError(
          isHi
            ? 'CSV फ़ाइल खाली है या उसमें डेटा पंक्तियाँ नहीं मिलीं।'
            : 'CSV file is empty or contains no data rows.'
        );
        return;
      }

      const fallbackMapping = detectCsvColumnsDeterministic(
        parsed.headers,
        parsed.rows.slice(0, 10)
      );

      let resolvedMapping: CsvColumnMapping = fallbackMapping;
      let nextInfo: { mode: 'ai' | 'fallback'; confidence?: string; message: string } = {
        mode: 'fallback',
        message: isHi
          ? 'कॉलम ऑटो-डिटेक्ट किए गए — नीचे जांचें और ज़रूरत हो तो बदलें।'
          : 'Columns auto-matched locally — review or adjust below.',
      };

      const isCanonicalTemplate =
        isExactCanonicalRamadanTemplateHeaders(parsed.headers) &&
        fallbackMapping.dateCol >= 0 &&
        fallbackMapping.sehriCol >= 0 &&
        fallbackMapping.iftarCol >= 0;

      if (isCanonicalTemplate) {
        nextInfo = {
          mode: 'ai',
          confidence: 'high',
          message: isHi
            ? 'टेम्पलेट कॉलम (Date, Sehri End Time, Iftar Time) तुरंत पहचान लिए गए।'
            : 'Template columns (Date, Sehri End Time, Iftar Time) matched immediately.',
        };
      } else {
        // Request server-side Gemini AI column recognition (uses cloud origin in Android APK)
        const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
        const timeoutId = controller
          ? window.setTimeout(() => controller.abort(), 12_000)
          : null;
        try {
          const resp = await fetch(resolveRamadanCsvAiEndpoint(), {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller?.signal,
            body: JSON.stringify({
              headers: parsed.headers.slice(0, 25),
              sampleRows: parsed.rows.slice(0, 5),
            }),
          });
          const data = await resp.json().catch(() => null);

          if (resp.ok && data?.ok && data?.mapping) {
            const aiMap = data.mapping as CsvColumnMapping;
            const hasAnyAiCol =
              aiMap.dateCol >= 0 || aiMap.sehriCol >= 0 || aiMap.iftarCol >= 0;
            if (hasAnyAiCol) {
              resolvedMapping = {
                dateCol: aiMap.dateCol >= 0 ? aiMap.dateCol : fallbackMapping.dateCol,
                sehriCol: aiMap.sehriCol >= 0 ? aiMap.sehriCol : fallbackMapping.sehriCol,
                iftarCol: aiMap.iftarCol >= 0 ? aiMap.iftarCol : fallbackMapping.iftarCol,
              };
              nextInfo = {
                mode: 'ai',
                confidence: data.confidence || 'high',
                message:
                  typeof data.notes === 'string' && data.notes.trim()
                    ? data.notes.trim()
                    : isHi
                    ? 'AI ने Date, Sehri और Iftar कॉलम पहचान लिए हैं।'
                    : 'AI recognized Date, Sehri End, and Iftar columns.',
              };
            }
          } else if (data?.error) {
            nextInfo = {
              mode: 'fallback',
              message: isHi
                ? `AI पहचान उपलब्ध नहीं (${data.error})। नीचे कॉलम मैपिंग जांचें।`
                : `AI column helper unavailable (${data.error}). Pre-matched columns locally — please verify below.`,
            };
          }
        } catch {
          nextInfo = {
            mode: 'fallback',
            message: isHi
              ? 'ऑफ़लाइन मोड: कॉलम स्थानीय रूप से पहचाने गए — कृपया नीचे जांचें।'
              : 'Offline mode: columns matched locally — please review mapping below.',
          };
        } finally {
          if (timeoutId !== null) window.clearTimeout(timeoutId);
        }
      }

      setFileName(file.name);
      setParsedCsv(parsed);
      setRecognitionInfo(nextInfo);
      setEnableManualAfterImport(true);
      applyColumnMapping(parsed, resolvedMapping);
    } catch {
      setUploadError(
        isHi
          ? 'CSV फ़ाइल पढ़ने में त्रुटि हुई। कृपया सही UTF-8 .csv फ़ाइल चुनें।'
          : 'Could not read CSV file. Please select a valid UTF-8 .csv file.'
      );
    } finally {
      // Reset input value after reading finishes so Android WebView never invalidates the File handle mid-read
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
      setIsAnalyzing(false);
    }
  };

  const handleMappingChange = (field: keyof CsvColumnMapping, value: number) => {
    if (!parsedCsv) return;
    const nextMapping: CsvColumnMapping = { ...mapping, [field]: value };
    applyColumnMapping(parsedCsv, nextMapping);
  };

  const handleEditRowField = (
    rowId: string,
    field: 'rawDate' | 'rawSehri' | 'rawIftar',
    value: string
  ) => {
    setEditableRows((prev) =>
      prev.map((row) => (row.rowId === rowId ? { ...row, [field]: value } : row))
    );
  };

  const handleDeleteRow = (rowId: string) => {
    setEditableRows((prev) => prev.filter((row) => row.rowId !== rowId));
  };

  const handleRemoveDuplicates = () => {
    if (!analysis) return;
    const seen = new Set<string>();
    const keptRowIds = new Set<string>();

    // Prefer keeping the first row without non-duplicate errors for each date
    for (const row of analysis.rows) {
      if (!row.normalizedDate) {
        keptRowIds.add(row.rowId);
        continue;
      }
      const nonDupIssues = row.issues.filter((i) => i !== 'duplicate_date');
      if (!seen.has(row.normalizedDate) && nonDupIssues.length === 0) {
        seen.add(row.normalizedDate);
        keptRowIds.add(row.rowId);
      }
    }
    // Second pass for duplicate dates where every copy had some issue — keep first copy
    for (const row of analysis.rows) {
      if (row.normalizedDate && !seen.has(row.normalizedDate)) {
        seen.add(row.normalizedDate);
        keptRowIds.add(row.rowId);
      }
    }

    setEditableRows((prev) => prev.filter((r) => keptRowIds.has(r.rowId)));
  };

  const handleAddMissingDates = () => {
    if (!analysis || analysis.missingDates.length === 0) return;
    setEditableRows((prev) => {
      const additions: EditableCsvRow[] = analysis.missingDates.map((iso, i) => ({
        rowId: `missing-${iso}-${Date.now()}-${i}`,
        sourceRowNumber: prev.length + i + 2,
        rawDate: iso,
        rawSehri: timetable.entries[iso]?.sehriEnd || '',
        rawIftar: timetable.entries[iso]?.iftar || '',
      }));
      const merged = [...prev, ...additions];
      return merged.sort((a, b) => a.rawDate.localeCompare(b.rawDate));
    });
  };

  const handleConfirmImport = () => {
    if (!analysis || !analysis.canConfirmImport) return;
    const nextTimetable = applyCsvPreviewToTimetable(timetable, analysis, {
      enableManualMode: enableManualAfterImport,
    });
    const summaryMsg = isHi
      ? `CSV से ${analysis.validCount} दिनों का सेहरी और इफ़्तार टाइमटेबल भर दिया गया। सेव करने के लिए 'रमज़ान टाइमटेबल सेव करें' दबाएं।`
      : `Populated ${analysis.validCount} Ramadan day${analysis.validCount === 1 ? '' : 's'} from CSV. Tap "Save Ramadan Timetable" to publish.`;
    onApplyImportedTimetable(nextTimetable, summaryMsg);
    resetPreview();
  };

  return (
    <div
      data-testid="ramadan-csv-import-section"
      className="bg-[#031F18] border border-[#1a5948] rounded-lg p-2.5 flex flex-col gap-2"
    >
      {/* Top Toolbar: Download Template + Upload CSV */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-start gap-2 min-w-0">
          <FileSpreadsheet className="w-4 h-4 text-[#F5C518] shrink-0 mt-0.5" />
          <div className="min-w-0">
            <div className="text-[11.5px] font-extrabold text-white leading-tight flex items-center gap-1.5 flex-wrap">
              <span>
                {isHi ? 'CSV फ़ाइल से पूरा महीना भरें' : 'Quick CSV Import (Optional)'}
              </span>
              <span className="text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#0c3c30] text-[#9be8cc] border border-[#246354]">
                UTF-8
              </span>
            </div>
            <p className="text-[10px] text-[#9ec4b8] leading-snug mt-0.5">
              {isHi
                ? 'टेम्पलेट डाउनलोड करें, समय भरें और अपलोड करें — नीचे मैनुअल एंट्री हमेशा उपलब्ध रहेगी।'
                : 'Download the template, fill Sehri & Iftar times, and upload — manual entry below stays unchanged.'}
            </p>
          </div>
        </div>

        <div className="flex items-center gap-1.5 flex-wrap">
          <button
            type="button"
            data-testid="btn-download-ramadan-csv-template"
            onClick={handleDownloadTemplate}
            className="px-2.5 py-1.5 rounded-lg bg-[#0b3b2f] hover:bg-[#125243] text-[#FFE27A] border border-[#246354] text-[10.5px] font-extrabold flex items-center gap-1.5 cursor-pointer transition-colors"
          >
            <Download className="w-3.5 h-3.5 shrink-0" />
            <span>{isHi ? 'CSV टेम्पलेट डाउनलोड' : 'Download CSV Template'}</span>
          </button>

          <label
            htmlFor="ramadan-csv-upload-input"
            role="button"
            tabIndex={isAnalyzing ? -1 : 0}
            aria-disabled={isAnalyzing}
            onKeyDown={(e) => {
              if (!isAnalyzing && (e.key === 'Enter' || e.key === ' ')) {
                e.preventDefault();
                fileInputRef.current?.click();
              }
            }}
            data-testid="btn-upload-ramadan-csv"
            className={`px-2.5 py-1.5 rounded-lg bg-[#F5C518] hover:bg-[#ffd54a] text-black text-[10.5px] font-extrabold flex items-center gap-1.5 cursor-pointer transition-colors select-none ${
              isAnalyzing ? 'opacity-60 pointer-events-none' : ''
            }`}
          >
            {isAnalyzing ? (
              <Loader2 className="w-3.5 h-3.5 shrink-0 animate-spin" />
            ) : (
              <Upload className="w-3.5 h-3.5 shrink-0" />
            )}
            <span>
              {isAnalyzing
                ? isHi
                  ? 'जांचा जा रहा है...'
                  : 'Analyzing...'
                : isHi
                ? 'CSV फ़ाइल अपलोड करें'
                : 'Upload CSV File'}
            </span>
          </label>

          <input
            id="ramadan-csv-upload-input"
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv,text/comma-separated-values,application/csv,application/vnd.ms-excel,text/plain"
            disabled={isAnalyzing}
            data-testid="input-ramadan-csv-file"
            onChange={handleFileSelected}
            className="sr-only"
          />
        </div>
      </div>

      {/* Template Download Confirmation */}
      {templateNotice && (
        <div
          data-testid="ramadan-csv-template-notice"
          className="flex items-center gap-1.5 px-2 py-1 rounded bg-[#0a3d30] border border-[#2FE6A1]/40 text-[#9be8cc] text-[10.5px] font-semibold"
        >
          <CheckCircle2 className="w-3.5 h-3.5 shrink-0 text-[#2FE6A1]" />
          <span>{templateNotice}</span>
        </div>
      )}

      {/* Upload Error Banner */}
      {uploadError && (
        <div
          data-testid="ramadan-csv-upload-error"
          className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded bg-red-950/60 border border-red-400/50 text-red-100 text-[10.5px] font-semibold"
        >
          <div className="flex items-center gap-1.5">
            <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-red-300" />
            <span>{uploadError}</span>
          </div>
          <button
            type="button"
            onClick={() => setUploadError(null)}
            aria-label="Dismiss CSV error"
            className="p-0.5 text-red-200 hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Interactive Editable Preview & Validation Panel */}
      {parsedCsv && analysis && (
        <div
          data-testid="ramadan-csv-preview-panel"
          className="mt-1 bg-[#021913] border border-[#246354] rounded-lg p-2.5 flex flex-col gap-2"
        >
          {/* Preview Header */}
          <div className="flex items-center justify-between gap-2 border-b border-[#144f40] pb-1.5">
            <div className="min-w-0">
              <div className="text-[11.5px] font-extrabold text-white truncate">
                {isHi ? 'CSV इम्पोर्ट प्रीव्यू:' : 'CSV Import Preview:'}{' '}
                <span className="text-[#F5C518]">{fileName}</span>
              </div>
              {recognitionInfo && (
                <div
                  data-testid="ramadan-csv-recognition-info"
                  className={`mt-0.5 flex items-center gap-1 text-[10px] ${
                    recognitionInfo.mode === 'ai' ? 'text-[#9be8cc]' : 'text-[#FFE27A]'
                  }`}
                >
                  <Sparkles className="w-3 h-3 shrink-0" />
                  <span>{recognitionInfo.message}</span>
                </div>
              )}
            </div>
            <button
              type="button"
              onClick={resetPreview}
              aria-label="Close CSV Preview"
              className="p-1 rounded bg-[#0b352b] hover:bg-[#134e40] text-[#cfe3dc] cursor-pointer shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {/* Column Mapping Selectors (Editable if user renamed headers) */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-1.5 bg-[#04241c] border border-[#144f40] rounded-lg p-2">
            {(
              [
                {
                  key: 'dateCol' as const,
                  label: isHi ? 'तारीख कॉलम (Date)' : 'Date Column',
                  testId: 'select-csv-col-date',
                },
                {
                  key: 'sehriCol' as const,
                  label: isHi ? 'सेहरी कॉलम (Sehri End)' : 'Sehri End Column',
                  testId: 'select-csv-col-sehri',
                },
                {
                  key: 'iftarCol' as const,
                  label: isHi ? 'इफ़्तार कॉलम (Iftar)' : 'Iftar Column',
                  testId: 'select-csv-col-iftar',
                },
              ] as const
            ).map((colDef) => (
              <label key={colDef.key} className="flex flex-col gap-0.5">
                <span className="text-[9.5px] font-bold text-[#9ec4b8] uppercase tracking-wider">
                  {colDef.label}
                </span>
                <select
                  data-testid={colDef.testId}
                  value={mapping[colDef.key]}
                  onChange={(e) =>
                    handleMappingChange(colDef.key, parseInt(e.target.value, 10))
                  }
                  className="bg-[#072e24] border border-[#246354] rounded px-1.5 py-1 text-[10.5px] font-semibold text-white focus:outline-none focus:border-[#F5C518]"
                >
                  <option value={-1}>
                    {isHi ? '— चुनें —' : '— Not mapped —'}
                  </option>
                  {parsedCsv.headers.map((headerName, idx) => (
                    <option key={idx} value={idx}>
                      {headerName || `Column ${idx + 1}`}
                    </option>
                  ))}
                </select>
              </label>
            ))}
          </div>

          {/* Validation Summary Bar */}
          <div
            data-testid="ramadan-csv-validation-summary"
            className="flex flex-wrap items-center justify-between gap-1.5 text-[10px] font-bold"
          >
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="px-2 py-0.5 rounded bg-[#0a3d30] text-[#2FE6A1] border border-[#2FE6A1]/35">
                {isHi ? 'सही:' : 'Valid:'} {analysis.validCount}/{analysis.rows.length}
              </span>
              {analysis.errorRowCount > 0 && (
                <span className="px-2 py-0.5 rounded bg-red-950/70 text-red-200 border border-red-400/50">
                  {isHi ? 'त्रुटियाँ:' : 'Issues:'} {analysis.errorRowCount}
                </span>
              )}
              {analysis.duplicateDates.length > 0 && (
                <span className="px-2 py-0.5 rounded bg-amber-950/70 text-amber-200 border border-amber-400/50">
                  {isHi ? 'डुप्लिकेट:' : 'Duplicates:'} {analysis.duplicateDates.length}
                </span>
              )}
              {analysis.missingDates.length > 0 && (
                <span className="px-2 py-0.5 rounded bg-amber-950/60 text-[#FFE27A] border border-[#F5C518]/40">
                  {isHi ? 'छूटी तारीखें:' : 'Missing Dates:'} {analysis.missingDates.length}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1.5 flex-wrap">
              {analysis.duplicateDates.length > 0 && (
                <button
                  type="button"
                  data-testid="btn-csv-remove-duplicates"
                  onClick={handleRemoveDuplicates}
                  className="px-2 py-0.5 rounded bg-amber-400/20 hover:bg-amber-400/30 text-amber-200 border border-amber-400/45 text-[10px] font-extrabold cursor-pointer"
                >
                  {isHi ? 'डुप्लिकेट हटाएं' : 'Remove Duplicates'}
                </button>
              )}
              {analysis.missingDates.length > 0 && (
                <button
                  type="button"
                  data-testid="btn-csv-add-missing"
                  onClick={handleAddMissingDates}
                  className="px-2 py-0.5 rounded bg-[#0e4a3b] hover:bg-[#14614d] text-[#9be8cc] border border-[#2FE6A1]/40 text-[10px] font-extrabold flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3 h-3" />
                  <span>{isHi ? 'छूटी तारीखें जोड़ें' : 'Add Missing Dates'}</span>
                </button>
              )}
            </div>
          </div>

          {/* Missing Dates Callout */}
          {analysis.missingDates.length > 0 && (
            <div
              data-testid="ramadan-csv-missing-dates"
              className="px-2 py-1.5 rounded bg-amber-950/40 border border-[#F5C518]/35 text-[10px] text-[#FFE27A]"
            >
              <span className="font-extrabold">
                {isHi
                  ? `रमज़ान अवधि (${analysis.effectiveStartDate} से ${analysis.effectiveTotalDays} दिन) में छूटी तारीखें: `
                  : `Missing dates in ${analysis.effectiveTotalDays}-day Ramadan range (from ${analysis.effectiveStartDate}): `}
              </span>
              <span className="android-num">
                {analysis.missingDates.slice(0, 6).join(', ')}
                {analysis.missingDates.length > 6
                  ? ` (+${analysis.missingDates.length - 6} more)`
                  : ''}
              </span>
            </div>
          )}

          {/* Scrollable Editable Preview List */}
          <div className="max-h-[280px] overflow-y-auto flex flex-col gap-1.5 pr-0.5">
            {analysis.rows.length === 0 ? (
              <div className="text-center py-4 text-[11px] text-[#9ec4b8]">
                {isHi
                  ? 'इम्पोर्ट के लिए कोई पंक्ति नहीं बची है।'
                  : 'No rows remaining to import.'}
              </div>
            ) : (
              analysis.rows.map((row, idx) => {
                const hasError = row.issues.some((i) => i !== 'duplicate_date');
                const isDupOnly = !hasError && row.issues.includes('duplicate_date');
                const cardClass = hasError
                  ? 'bg-red-950/35 border-red-400/50'
                  : isDupOnly
                  ? 'bg-amber-950/35 border-amber-400/50'
                  : 'bg-[#04241c] border-[#144f40]';

                return (
                  <div
                    key={row.rowId}
                    data-testid={`csv-preview-row-${idx}`}
                    className={`rounded-lg border p-1.5 flex flex-col gap-1 ${cardClass}`}
                  >
                    <div className="grid grid-cols-[minmax(0,1.25fr)_minmax(0,1fr)_minmax(0,1fr)_auto] gap-1.5 items-center">
                      <input
                        type="text"
                        aria-label={`Row ${idx + 1} Date`}
                        data-testid={`csv-edit-date-${idx}`}
                        value={row.rawDate}
                        placeholder="YYYY-MM-DD"
                        onChange={(e) =>
                          handleEditRowField(row.rowId, 'rawDate', e.target.value)
                        }
                        className={`w-full min-w-0 bg-[#072e24] border rounded px-1.5 py-1 text-[10.5px] font-bold text-white android-num focus:outline-none focus:border-[#F5C518] ${
                          row.issues.includes('invalid_date') ||
                          row.issues.includes('duplicate_date')
                            ? 'border-red-400'
                            : 'border-[#246354]'
                        }`}
                      />
                      <input
                        type="text"
                        aria-label={`Row ${idx + 1} Sehri End Time`}
                        data-testid={`csv-edit-sehri-${idx}`}
                        value={row.rawSehri}
                        placeholder="04:45"
                        onChange={(e) =>
                          handleEditRowField(row.rowId, 'rawSehri', e.target.value)
                        }
                        className={`w-full min-w-0 bg-[#072e24] border rounded px-1.5 py-1 text-[10.5px] font-bold text-white android-num focus:outline-none focus:border-[#F5C518] ${
                          row.issues.includes('invalid_sehri') ||
                          row.issues.includes('invalid_order')
                            ? 'border-red-400'
                            : 'border-[#246354]'
                        }`}
                      />
                      <input
                        type="text"
                        aria-label={`Row ${idx + 1} Iftar Time`}
                        data-testid={`csv-edit-iftar-${idx}`}
                        value={row.rawIftar}
                        placeholder="17:58"
                        onChange={(e) =>
                          handleEditRowField(row.rowId, 'rawIftar', e.target.value)
                        }
                        className={`w-full min-w-0 bg-[#072e24] border rounded px-1.5 py-1 text-[10.5px] font-bold text-white android-num focus:outline-none focus:border-[#F5C518] ${
                          row.issues.includes('invalid_iftar') ||
                          row.issues.includes('invalid_order')
                            ? 'border-red-400'
                            : 'border-[#246354]'
                        }`}
                      />
                      <button
                        type="button"
                        data-testid={`csv-delete-row-${idx}`}
                        aria-label={`Remove row ${idx + 1}`}
                        onClick={() => handleDeleteRow(row.rowId)}
                        className="p-1 rounded bg-[#0c352a] hover:bg-red-900/60 text-[#9ec4b8] hover:text-red-200 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    {row.issueMessages.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1 text-[9.5px] font-bold text-red-200">
                        <AlertTriangle className="w-3 h-3 shrink-0 text-amber-300" />
                        <span>{row.issueMessages.join(' • ')}</span>
                      </div>
                    )}
                  </div>
                );
              })
            )}
          </div>

          {/* Footer Confirmation Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#144f40] pt-2">
            <label className="flex items-center gap-1.5 text-[10.5px] font-semibold text-[#cfe3dc] cursor-pointer">
              <input
                type="checkbox"
                data-testid="checkbox-csv-enable-manual"
                checked={enableManualAfterImport}
                onChange={(e) => setEnableManualAfterImport(e.target.checked)}
                className="accent-[#F5C518] w-3.5 h-3.5"
              />
              <span>
                {isHi
                  ? 'इम्पोर्ट के बाद मैनुअल मोड चालू करें'
                  : 'Enable Manual Mode after import'}
              </span>
            </label>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                data-testid="btn-cancel-csv-import"
                onClick={resetPreview}
                className="px-2.5 py-1.5 rounded-lg bg-[#0b352b] hover:bg-[#134e40] text-[#cfe3dc] border border-[#246354] text-[10.5px] font-bold cursor-pointer"
              >
                {isHi ? 'रद्द करें' : 'Cancel'}
              </button>
              <button
                type="button"
                data-testid="btn-confirm-csv-import"
                disabled={!analysis.canConfirmImport}
                onClick={handleConfirmImport}
                className="px-3 py-1.5 rounded-lg bg-[#2FE6A1] hover:bg-[#49f0b1] disabled:opacity-45 disabled:cursor-not-allowed text-black text-[10.5px] font-extrabold flex items-center gap-1.5 cursor-pointer transition-colors"
              >
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {isHi
                    ? `टाइमटेबल में भरें (${analysis.validCount})`
                    : `Confirm & Populate (${analysis.validCount})`}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
