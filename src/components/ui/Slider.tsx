import React from "react";

export interface SliderProps
  extends Omit<
    React.InputHTMLAttributes<HTMLInputElement>,
    "max" | "min" | "onChange" | "step" | "type" | "value"
  > {
  value: number;
  min?: number;
  max?: number;
  step?: number;
  buttonStep?: number;
  decreaseLabel: string;
  increaseLabel: string;
  onValueChange: (value: number) => void;
}

type SliderStyle = React.CSSProperties & {
  "--clay-slider-progress": string;
};

export const Slider = React.forwardRef<HTMLInputElement, SliderProps>(
  (
    {
      className = "",
      buttonStep,
      decreaseLabel,
      disabled,
      increaseLabel,
      max = 100,
      min = 0,
      onValueChange,
      step = 1,
      style,
      value,
      ...props
    },
    ref,
  ) => {
    const boundedValue = Math.max(min, Math.min(max, value));
    const controlStep = buttonStep ?? step;
    const range = max - min;
    const progress = range > 0 ? ((boundedValue - min) / range) * 100 : 0;
    const sliderStyle: SliderStyle = {
      ...style,
      "--clay-slider-progress": `${progress}%`,
    };

    return (
      <div className="flex w-full items-center gap-3">
        <button
          type="button"
          aria-label={decreaseLabel}
          disabled={disabled || boundedValue <= min}
          onClick={() => onValueChange(Math.max(min, boundedValue - controlStep))}
          className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-clay-surface font-baloo text-xl font-bold text-clay-primary shadow-clay-raised transition-all duration-200 ease-in-out active:scale-95 active:shadow-clay-pressed disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
        >
          −
        </button>
        <input
          {...props}
          ref={ref}
          type="range"
          min={min}
          max={max}
          step={step}
          value={boundedValue}
          disabled={disabled}
          style={sliderStyle}
          onChange={(event) => onValueChange(Number(event.target.value))}
          className={`clay-slider min-w-0 flex-1 ${className}`}
        />
        <button
          type="button"
          aria-label={increaseLabel}
          disabled={disabled || boundedValue >= max}
          onClick={() => onValueChange(Math.min(max, boundedValue + controlStep))}
          className="flex h-11 w-11 flex-none items-center justify-center rounded-full bg-clay-surface font-baloo text-xl font-bold text-clay-primary shadow-clay-raised transition-all duration-200 ease-in-out active:scale-95 active:shadow-clay-pressed disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none"
        >
          +
        </button>
      </div>
    );
  },
);

Slider.displayName = "Slider";
