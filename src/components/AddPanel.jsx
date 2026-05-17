// src/components/AddPanel.jsx
import React, { useState, useCallback, useEffect, useRef } from 'react';
import {
  Plus,
  X,
  Upload,
  Loader2,
  Check,
  RotateCcw,
  AlertCircle,
  Building2,
  BadgeCheck,
  MapPin,
  Calendar,
} from 'lucide-react';
import {
  extractFromImage,
  friendlyErrorMessage,
  isRetryableError,
} from '../lib/extract';
import { isSameEntry } from '../lib/constants';

const MAX_CONCURRENT = 2;
const MAX_RETRIES = 4;
const sleep = (ms) => new Promise((res) => setTimeout(res, ms));

export default function AddPanel({ entries, onClose, onSaveAll }) {
  const [uploads, setUploads] = useState([]);
  const [generalError, setGeneralError] = useState(null);
  const [savingAll, setSavingAll] = useState(false);
  const [dragOver, setDragOver] = useState(false);
  const fileInputRef = useRef(null);
  const activeCount = useRef(0);
  const pendingQueue = useRef([]);
  // entries는 추출 시 중복 검사에 쓰이는데, 상태가 변해도 최신값 참조하도록 ref로 보관
  const entriesRef = useRef(entries);
  useEffect(() => {
    entriesRef.current = entries;
  }, [entries]);

  // 배경 스크롤 잠금
  useEffect(() => {
    const original = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = original;
    };
  }, []);

  const runNext = () => {
    if (activeCount.current >= MAX_CONCURRENT) return;
    if (pendingQueue.current.length === 0) return;
    const task = pendingQueue.current.shift();
    activeCount.current += 1;
    task().finally(() => {
      activeCount.current -= 1;
      runNext();
    });
    if (
      activeCount.current < MAX_CONCURRENT &&
      pendingQueue.current.length > 0
    ) {
      runNext();
    }
  };

  const extractOne = async (uploadId, base64, mimeType, attempt = 0) => {
    setUploads((prev) =>
      prev.map((u) =>
        u.id === uploadId
          ? {
              ...u,
              status: 'extracting',
              error: null,
              retryAttempt: attempt > 0 ? attempt : undefined,
            }
          : u
      )
    );

    try {
      const parsed = await extractFromImage({ base64, mimeType });

      setUploads((prev) => {
        // 기존 entries와 중복 확인 (최신 entries 사용)
        const dupInBoard = entriesRef.current.some((e) =>
          isSameEntry(e, parsed)
        );
        // 같은 batch의 다른 항목과 중복?
        const dupInBatch = prev.some(
          (u) =>
            u.id !== uploadId &&
            (u.status === 'done' || u.status === 'duplicate') &&
            u.extracted &&
            isSameEntry(u.extracted, parsed)
        );

        const newStatus = dupInBoard || dupInBatch ? 'duplicate' : 'done';

        return prev.map((u) =>
          u.id === uploadId
            ? { ...u, status: newStatus, extracted: parsed }
            : u
        );
      });
    } catch (err) {
      if (isRetryableError(err) && attempt < MAX_RETRIES) {
        const delay = 1500 * Math.pow(2, attempt) + Math.random() * 500;
        setUploads((prev) =>
          prev.map((u) =>
            u.id === uploadId
              ? {
                  ...u,
                  status: 'waiting',
                  error: null,
                  retryAttempt: attempt + 1,
                  waitMessage: '잠시 후 자동으로 다시 시도됩니다',
                }
              : u
          )
        );
        await sleep(delay);
        return extractOne(uploadId, base64, mimeType, attempt + 1);
      }

      console.error('Extract error:', err);
      setUploads((prev) =>
        prev.map((u) =>
          u.id === uploadId
            ? {
                ...u,
                status: 'error',
                error: friendlyErrorMessage(err),
              }
            : u
        )
      );
    }
  };

  const enqueueExtract = (uploadId, base64, mimeType) => {
    pendingQueue.current.push(() => extractOne(uploadId, base64, mimeType));
    runNext();
  };

  const handleFiles = (fileList) => {
    if (!fileList || fileList.length === 0) return;
    const fileArray = Array.from(fileList);
    const validFiles = fileArray.filter((f) => f.type.startsWith('image/'));

    if (validFiles.length === 0) {
      setGeneralError('이미지 파일만 업로드할 수 있습니다.');
      return;
    }
    if (validFiles.length < fileArray.length) {
      setGeneralError(
        `${fileArray.length - validFiles.length}개의 파일이 이미지가 아니어서 제외되었습니다.`
      );
    } else {
      setGeneralError(null);
    }

    validFiles.forEach((file) => {
      const reader = new FileReader();
      reader.onload = (e) => {
        const dataUrl = e.target.result;
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const base64 = dataUrl.split(',')[1];
        const mimeType = file.type;
        const newUpload = {
          id,
          dataUrl,
          base64,
          mimeType,
          fileName: file.name,
          status: 'queued',
          extracted: null,
          error: null,
        };
        setUploads((prev) => [...prev, newUpload]);
        enqueueExtract(id, base64, mimeType);
      };
      reader.readAsDataURL(file);
    });

    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const handleDrop = useCallback((e) => {
    e.preventDefault();
    setDragOver(false);
    handleFiles(e.dataTransfer.files);
  }, []);

  const removeUpload = (id) => {
    setUploads((prev) => prev.filter((u) => u.id !== id));
  };

  const retryUpload = (upload) => {
    setUploads((prev) =>
      prev.map((u) =>
        u.id === upload.id
          ? { ...u, status: 'queued', error: null, retryAttempt: undefined }
          : u
      )
    );
    enqueueExtract(upload.id, upload.base64, upload.mimeType);
  };

  const retryAllFailed = () => {
    uploads
      .filter((u) => u.status === 'error')
      .forEach((u) => {
        setUploads((prev) =>
          prev.map((x) =>
            x.id === u.id
              ? { ...x, status: 'queued', error: null, retryAttempt: undefined }
              : x
          )
        );
        enqueueExtract(u.id, u.base64, u.mimeType);
      });
  };

  const updateExtracted = (id, field, value) => {
    setUploads((prev) =>
      prev.map((u) =>
        u.id === id
          ? { ...u, extracted: { ...u.extracted, [field]: value } }
          : u
      )
    );
  };

  const reset = () => {
    setUploads([]);
    setGeneralError(null);
    setSavingAll(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const doneUploads = uploads.filter((u) => u.status === 'done');
  const duplicateCount = uploads.filter(
    (u) => u.status === 'duplicate'
  ).length;
  const inProgressCount = uploads.filter(
    (u) =>
      u.status === 'extracting' ||
      u.status === 'queued' ||
      u.status === 'waiting'
  ).length;
  const errorCount = uploads.filter((u) => u.status === 'error').length;

  const saveAll = async () => {
    if (doneUploads.length === 0) return;
    setSavingAll(true);
    try {
      const baseTime = Date.now();
      const newEntries = doneUploads.map((u, idx) => ({
        id: `${baseTime + idx}-${Math.random().toString(36).slice(2, 8)}`,
        ...u.extracted,
        registeredAt: new Date(baseTime + idx).toISOString(),
      }));
      await onSaveAll(newEntries);
      onClose();
    } catch (err) {
      console.error('Save error:', err);
      setGeneralError(
        '저장에 실패했습니다. 네트워크를 확인하고 다시 시도해주세요.'
      );
      setSavingAll(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-40 bg-stone-900/40 flex items-end sm:items-center justify-center sm:p-4 overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="bg-white sm:rounded-2xl rounded-t-2xl shadow-2xl w-full sm:max-w-2xl max-h-[95vh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 헤더 */}
        <div className="px-5 py-4 border-b border-stone-100 flex items-center justify-between bg-stone-50 flex-shrink-0">
          <div className="flex items-center gap-2">
            <Plus className="w-4 h-4 text-stone-700" strokeWidth={2.5} />
            <h2 className="font-semibold text-stone-900">신규처 일괄 추가</h2>
            <span className="text-xs text-stone-500 ml-1 hidden sm:inline">
              · 여러 장 한번에 업로드 가능
            </span>
          </div>
          <button
            onClick={onClose}
            className="text-stone-500 hover:text-stone-900 active:bg-stone-200 transition-colors p-1.5 rounded-lg"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* 본문 */}
        <div className="flex-1 overflow-y-auto p-5">
          {/* 업로드 영역 */}
          <div
            onDrop={handleDrop}
            onDragOver={(e) => {
              e.preventDefault();
              setDragOver(true);
            }}
            onDragLeave={(e) => {
              e.preventDefault();
              setDragOver(false);
            }}
            onClick={() => fileInputRef.current?.click()}
            className={`cursor-pointer rounded-xl border-2 border-dashed transition-all duration-300 ${
              dragOver
                ? 'border-amber-700 bg-amber-50'
                : 'border-stone-300 bg-stone-50/50 hover:border-stone-400 hover:bg-stone-50'
            }`}
            style={{ padding: uploads.length === 0 ? '3rem 2rem' : '1.5rem' }}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={(e) => handleFiles(e.target.files)}
              className="hidden"
            />
            <div className="flex flex-col items-center text-center">
              <div
                className={`rounded-full bg-stone-900 flex items-center justify-center shadow-lg ${
                  uploads.length === 0 ? 'w-12 h-12 mb-4' : 'w-9 h-9 mb-2'
                }`}
              >
                <Upload
                  className={`text-amber-50 ${
                    uploads.length === 0 ? 'w-5 h-5' : 'w-4 h-4'
                  }`}
                  strokeWidth={2}
                />
              </div>
              {uploads.length === 0 ? (
                <>
                  <p className="text-base font-semibold text-stone-900 mb-1">
                    여러 이미지를 한번에 끌어다 놓거나 클릭해서 업로드
                  </p>
                  <p className="text-sm text-stone-500">
                    PNG · JPG · WEBP · 한번에 여러 장 선택 가능
                  </p>
                </>
              ) : (
                <p className="text-sm font-medium text-stone-700">
                  + 이미지 더 추가하기
                </p>
              )}
            </div>
          </div>

          {/* 진행 상태 */}
          {uploads.length > 0 && (
            <div className="mt-4 flex items-center justify-between gap-2 bg-stone-50 border border-stone-200 rounded-xl px-3 sm:px-4 py-2.5 flex-wrap">
              <div className="flex items-center gap-2 sm:gap-3 text-sm flex-wrap">
                <span className="font-semibold text-stone-900">
                  총 {uploads.length}장
                </span>
                <span className="text-stone-300 hidden sm:inline">·</span>
                <div className="flex items-center gap-2 sm:gap-3 text-xs flex-wrap">
                  {inProgressCount > 0 && (
                    <span className="flex items-center gap-1 text-stone-600">
                      <Loader2 className="w-3 h-3 animate-spin" />
                      진행 {inProgressCount}
                    </span>
                  )}
                  {doneUploads.length > 0 && (
                    <span className="flex items-center gap-1 text-emerald-700">
                      <Check className="w-3 h-3" strokeWidth={2.5} />
                      완료 {doneUploads.length}
                    </span>
                  )}
                  {duplicateCount > 0 && (
                    <span className="flex items-center gap-1 text-amber-700">
                      <AlertCircle className="w-3 h-3" />
                      중복 {duplicateCount}
                    </span>
                  )}
                  {errorCount > 0 && (
                    <span className="flex items-center gap-1 text-red-600">
                      <AlertCircle className="w-3 h-3" />
                      실패 {errorCount}
                    </span>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-3">
                {errorCount > 0 && (
                  <button
                    onClick={retryAllFailed}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-stone-900 hover:underline active:text-stone-700"
                  >
                    <RotateCcw className="w-3 h-3" />
                    실패 전체 재시도
                  </button>
                )}
                <button
                  onClick={reset}
                  className="text-xs text-stone-500 hover:text-stone-900 active:text-stone-700 font-medium"
                >
                  전체 초기화
                </button>
              </div>
            </div>
          )}

          {/* 업로드 항목들 */}
          {uploads.length > 0 && (
            <div className="mt-4 space-y-3">
              {uploads.map((upload, idx) => (
                <UploadItem
                  key={upload.id}
                  upload={upload}
                  idx={idx}
                  onRemove={() => removeUpload(upload.id)}
                  onRetry={() => retryUpload(upload)}
                  onUpdateField={(field, value) =>
                    updateExtracted(upload.id, field, value)
                  }
                />
              ))}
            </div>
          )}

          {generalError && (
            <div className="mt-4 bg-red-50 border border-red-200 rounded-xl p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="text-sm font-semibold text-red-900">알림</p>
                <p className="text-sm text-red-700 mt-0.5">{generalError}</p>
              </div>
            </div>
          )}
        </div>

        {/* 푸터 */}
        {uploads.length > 0 && (
          <div className="px-5 py-3 border-t border-stone-100 bg-stone-50 flex items-center gap-3 flex-shrink-0">
            <button
              onClick={onClose}
              disabled={savingAll}
              className="px-4 py-3 bg-white border border-stone-200 text-stone-700 rounded-xl hover:bg-stone-50 transition-all font-medium disabled:opacity-50"
            >
              취소
            </button>
            <button
              onClick={saveAll}
              disabled={
                doneUploads.length === 0 || inProgressCount > 0 || savingAll
              }
              className="flex-1 bg-emerald-700 hover:bg-emerald-800 disabled:bg-stone-300 disabled:cursor-not-allowed text-white font-semibold py-3 rounded-xl transition-all flex items-center justify-center gap-2 shadow-md"
            >
              {savingAll ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  저장 중...
                </>
              ) : inProgressCount > 0 ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  {inProgressCount}장 처리 중...
                </>
              ) : (
                <>
                  <Check className="w-4 h-4" strokeWidth={2.5} />
                  {doneUploads.length}건 일괄 등록하기
                </>
              )}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

function UploadItem({ upload, idx, onRemove, onRetry, onUpdateField }) {
  return (
    <div
      className={`border rounded-xl overflow-hidden shadow-sm transition-all ${
        upload.status === 'duplicate'
          ? 'bg-amber-50/30 border-amber-200'
          : 'bg-white border-stone-200'
      }`}
    >
      <div className="flex items-stretch">
        {/* 썸네일 */}
        <div className="w-24 sm:w-32 flex-shrink-0 bg-stone-100 border-r border-stone-200 flex items-center justify-center relative">
          <img
            src={upload.dataUrl}
            alt={`upload ${idx + 1}`}
            className="w-full h-full object-cover"
          />
          <span className="absolute top-1.5 left-1.5 bg-stone-900/80 text-amber-50 text-[10px] font-bold px-1.5 py-0.5 rounded">
            #{idx + 1}
          </span>
        </div>

        {/* 콘텐츠 */}
        <div className="flex-1 min-w-0 p-3">
          <div className="flex items-center justify-between mb-2">
            {upload.status === 'queued' && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500">
                <Loader2 className="w-3 h-3 animate-spin" />
                대기 중...
              </span>
            )}
            {upload.status === 'extracting' && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-700">
                <Loader2 className="w-3 h-3 animate-spin" />
                정보 추출 중
                {upload.retryAttempt ? ` (재시도 ${upload.retryAttempt})` : '...'}
              </span>
            )}
            {upload.status === 'waiting' && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                <Loader2 className="w-3 h-3 animate-spin" />
                재시도 대기 중
              </span>
            )}
            {upload.status === 'done' && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                <Check className="w-3 h-3" strokeWidth={2.5} />
                추출 완료
              </span>
            )}
            {upload.status === 'duplicate' && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700">
                <AlertCircle className="w-3 h-3" />
                이미 등록된 신바람
              </span>
            )}
            {upload.status === 'error' && (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-red-600">
                <AlertCircle className="w-3 h-3" />
                추출 실패
              </span>
            )}
            <button
              onClick={onRemove}
              className="text-stone-400 hover:text-red-600 active:bg-stone-100 transition-colors p-2 -mr-1 rounded"
              title="이 항목 제거"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          {(upload.status === 'queued' || upload.status === 'extracting') && (
            <div className="space-y-1.5">
              <div className="h-3 bg-stone-100 rounded animate-pulse" />
              <div className="h-3 bg-stone-100 rounded animate-pulse w-3/4" />
            </div>
          )}

          {upload.status === 'waiting' && (
            <div className="bg-amber-50 border border-amber-200 rounded-md p-2">
              <p className="text-[11px] text-amber-900 leading-relaxed">
                {upload.waitMessage || '잠시 후 자동으로 다시 시도됩니다'}
              </p>
            </div>
          )}

          {upload.status === 'duplicate' && upload.extracted && (
            <div className="bg-amber-50 border border-amber-200 rounded-md p-2 space-y-1">
              <p className="text-[11px] text-amber-900 leading-relaxed">
                <span className="font-bold">
                  {upload.extracted.hospital || '병원명 없음'}
                </span>
                은(는) 이미 게시판에 등록되어 있어 자동 제외됩니다.
              </p>
              <p className="text-[10px] text-amber-700/80 truncate">
                {upload.extracted.address || ''}
              </p>
            </div>
          )}

          {upload.status === 'error' && (
            <div>
              <p className="text-xs text-red-600 mb-2 line-clamp-2">
                {upload.error}
              </p>
              <button
                onClick={onRetry}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md bg-stone-900 hover:bg-stone-800 text-white text-xs font-semibold"
              >
                <RotateCcw className="w-3 h-3" />
                다시 시도
              </button>
            </div>
          )}

          {upload.status === 'done' && upload.extracted && (
            <div className="space-y-1.5">
              {[
                { key: 'hospital', Icon: Building2, label: '병원명' },
                { key: 'licenseDate', Icon: BadgeCheck, label: '인허가일자' },
                { key: 'address', Icon: MapPin, label: '주소' },
                { key: 'date', Icon: Calendar, label: '메일 수신일' },
              ].map(({ key, Icon, label }) => (
                <div
                  key={key}
                  className="flex items-center gap-2"
                >
                  <Icon
                    className="w-3 h-3 text-stone-400 flex-shrink-0"
                    title={label}
                  />
                  <input
                    type="text"
                    value={upload.extracted[key] || ''}
                    onChange={(e) => onUpdateField(key, e.target.value)}
                    placeholder={label}
                    className="flex-1 min-w-0 bg-transparent text-stone-900 leading-relaxed focus:outline-none focus:bg-stone-50 focus:px-1.5 focus:py-0.5 focus:rounded focus:border focus:border-stone-300 transition-all py-0.5"
                    style={{ fontSize: '16px' }}
                  />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
