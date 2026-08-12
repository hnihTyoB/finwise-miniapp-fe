import React, { PointerEvent, useEffect, useRef, useState } from "react";

import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import { useI18n } from "@/i18n";

export interface AvatarPosition {
  x: number;
  y: number;
}

interface AvatarEditorModalProps {
  isOpen: boolean;
  imageUrl: string | null;
  position: AvatarPosition;
  hasStoredAvatar: boolean;
  isSaving: boolean;
  onClose: () => void;
  onFileChange: (file: File) => void;
  onPositionChange: (position: AvatarPosition) => void;
  onSave: () => void;
  onDelete: () => void;
}

interface DragStart {
  pointerX: number;
  pointerY: number;
  position: AvatarPosition;
}

interface AvatarAdjustmentControlProps {
  id: string;
  label: string;
  value: number;
  displayValue: string;
  min: number;
  max: number;
  sliderStep: number;
  buttonStep: number;
  disabled: boolean;
  locked?: boolean;
  lockedMessage?: string;
  decreaseLabel: string;
  increaseLabel: string;
  onChange: (value: number) => void;
}

const clampPosition = (value: number): number =>
  Math.min(100, Math.max(0, Math.round(value)));

const AvatarAdjustmentControl: React.FC<AvatarAdjustmentControlProps> = ({
  id,
  label,
  value,
  displayValue,
  min,
  max,
  sliderStep,
  buttonStep,
  disabled,
  locked = false,
  lockedMessage,
  decreaseLabel,
  increaseLabel,
  onChange,
}) => {
  const { t } = useI18n();

  return (
  <div
    className={`grid w-full grid-cols-[4.5rem_1fr_2.5rem] items-center gap-2 transition-all duration-200 ease-in-out ${locked ? "opacity-55" : ""}`}
    title={locked ? lockedMessage : undefined}
  >
    <label htmlFor={id} className="flex items-center gap-1 font-nunito text-sm font-bold text-clay-text">
      {label}
      {locked && (
        <svg
          aria-label={t("avatarEditor.locked")}
          viewBox="0 0 24 24"
          className="h-3.5 w-3.5 text-clay-text-muted"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="5" y="10" width="14" height="10" rx="3" />
          <path d="M8 10V7a4 4 0 0 1 8 0v3" />
        </svg>
      )}
    </label>
    <div className="flex items-center gap-2">
      <button
        type="button"
        aria-label={decreaseLabel}
        disabled={disabled || value <= min}
        onClick={() => onChange(Math.max(min, value - buttonStep))}
        className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-clay-surface font-baloo text-lg font-bold text-clay-primary shadow-clay-raised transition-all duration-200 ease-in-out active:shadow-clay-pressed disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
      >
        −
      </button>
      <input
        id={id}
        aria-label={label}
        type="range"
        min={min}
        max={max}
        step={sliderStep}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
        className="min-w-0 flex-1 cursor-pointer accent-clay-primary disabled:cursor-not-allowed disabled:opacity-50"
      />
      <button
        type="button"
        aria-label={increaseLabel}
        disabled={disabled || value >= max}
        onClick={() => onChange(Math.min(max, value + buttonStep))}
        className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-clay-surface font-baloo text-lg font-bold text-clay-primary shadow-clay-raised transition-all duration-200 ease-in-out active:shadow-clay-pressed disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
      >
        +
      </button>
    </div>
    <span className="text-right font-nunito text-xs font-bold text-clay-text-muted">
      {displayValue}
    </span>
  </div>
  );
};

export const AvatarEditorModal: React.FC<AvatarEditorModalProps> = ({
  isOpen,
  imageUrl,
  position,
  hasStoredAvatar,
  isSaving,
  onClose,
  onFileChange,
  onPositionChange,
  onSave,
  onDelete,
}) => {
  const { t } = useI18n();
  const dragStart = useRef<DragStart | null>(null);
  const [imageSize, setImageSize] = useState<{ width: number; height: number } | null>(null);
  const canAdjustHorizontal = imageSize !== null
    && imageSize.width > imageSize.height;
  const canAdjustVertical = imageSize !== null
    && imageSize.height > imageSize.width;

  useEffect(() => {
    setImageSize(null);
  }, [imageUrl]);

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (!imageUrl || isSaving || (!canAdjustHorizontal && !canAdjustVertical)) return;

    event.currentTarget.setPointerCapture(event.pointerId);
    dragStart.current = {
      pointerX: event.clientX,
      pointerY: event.clientY,
      position,
    };
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    if (!dragStart.current) return;

    const bounds = event.currentTarget.getBoundingClientRect();
    const deltaX = ((event.clientX - dragStart.current.pointerX) / bounds.width) * 100;
    const deltaY = ((event.clientY - dragStart.current.pointerY) / bounds.height) * 100;

    onPositionChange({
      x: canAdjustHorizontal
        ? clampPosition(dragStart.current.position.x - deltaX)
        : dragStart.current.position.x,
      y: canAdjustVertical
        ? clampPosition(dragStart.current.position.y - deltaY)
        : dragStart.current.position.y,
    });
  };

  const stopDragging = (event: PointerEvent<HTMLDivElement>) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    dragStart.current = null;
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={isSaving ? () => undefined : onClose}
      title={t("avatarEditor.title")}
      footer={
        <div className="flex w-full flex-wrap items-center justify-end gap-2">
          {hasStoredAvatar && (
            <Button
              type="button"
              variant="ghost"
              disabled={isSaving}
              onClick={onDelete}
              className="mr-auto px-3 text-sm text-clay-expense"
            >
              {t("avatarEditor.delete")}
            </Button>
          )}
          <Button
            type="button"
            variant="ghost"
            disabled={isSaving}
            onClick={onClose}
            className="px-3 text-sm"
          >
            {t("common.cancel")}
          </Button>
          <Button
            type="button"
            variant="primary"
            disabled={!imageUrl || isSaving}
            onClick={onSave}
            className="px-4 text-sm"
          >
            {isSaving ? t("common.saving") : t("avatarEditor.save")}
          </Button>
        </div>
      }
    >
      <div className="flex flex-col items-center gap-4">
        <div
          role="application"
          aria-label={t("avatarEditor.dragLabel")}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={stopDragging}
          onPointerCancel={stopDragging}
          className={`h-56 w-56 touch-none select-none overflow-hidden rounded-full border-4 border-clay-highlight bg-clay-bg shadow-clay-pressed transition-all duration-200 ease-in-out ${canAdjustHorizontal || canAdjustVertical ? "cursor-grab active:cursor-grabbing" : "cursor-not-allowed"}`}
        >
          {imageUrl ? (
            <img
              src={imageUrl}
              alt={t("avatarEditor.previewAlt")}
              draggable={false}
              className="h-full w-full pointer-events-none rounded-full object-cover"
              style={{
                objectPosition: `${position.x}% ${position.y}%`,
              }}
              onLoad={(event) => setImageSize({
                width: event.currentTarget.naturalWidth,
                height: event.currentTarget.naturalHeight,
              })}
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center px-8 text-center font-nunito text-sm font-semibold text-clay-text-muted">
              {t("avatarEditor.selectToStart")}
            </div>
          )}
        </div>

        <p className="clay-caption text-center">
          {t("avatarEditor.instruction")}
        </p>

        <div className="flex w-full flex-col gap-3">
          <AvatarAdjustmentControl
            id="avatar-position-x"
            label={t("avatarEditor.horizontal")}
            value={position.x}
            displayValue={`${position.x}%`}
            min={0}
            max={100}
            sliderStep={1}
            buttonStep={5}
            disabled={!imageUrl || isSaving || !canAdjustHorizontal}
            locked={Boolean(imageUrl && imageSize && !canAdjustHorizontal)}
            lockedMessage={t("avatarEditor.horizontalLocked")}
            decreaseLabel={t("avatarEditor.moveLeft")}
            increaseLabel={t("avatarEditor.moveRight")}
            onChange={(x) => onPositionChange({ ...position, x })}
          />
          <AvatarAdjustmentControl
            id="avatar-position-y"
            label={t("avatarEditor.vertical")}
            value={position.y}
            displayValue={`${position.y}%`}
            min={0}
            max={100}
            sliderStep={1}
            buttonStep={5}
            disabled={!imageUrl || isSaving || !canAdjustVertical}
            locked={Boolean(imageUrl && imageSize && !canAdjustVertical)}
            lockedMessage={t("avatarEditor.verticalLocked")}
            decreaseLabel={t("avatarEditor.moveUp")}
            increaseLabel={t("avatarEditor.moveDown")}
            onChange={(y) => onPositionChange({ ...position, y })}
          />
        </div>

        <label className="inline-flex cursor-pointer items-center rounded-full bg-clay-surface px-5 py-2.5 font-nunito text-sm font-bold text-clay-primary shadow-clay-raised transition-all duration-200 ease-in-out active:shadow-clay-pressed">
          {imageUrl ? t("avatarEditor.chooseAnother") : t("avatarEditor.choose")}
          <input
            type="file"
            accept="image/jpeg,image/png,image/webp"
            disabled={isSaving}
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) onFileChange(file);
              event.target.value = "";
            }}
          />
        </label>
        <span className="clay-caption">{t("avatarEditor.fileHint")}</span>
      </div>
    </Modal>
  );
};
