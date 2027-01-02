/** The number on the shirt. Drawn rather than written: every device shows the same. */
import { INK } from "./ink.tsx";

/** 26 wide around 0, from 55 to 97. */
const DIGITS = [
  "M0 55C-17 55-17 97 0 97C17 97 17 55 0 55Z",
  "M-9 64L3 55V97",
  "M-12 66C-11 51 13 51 12 67C11 78-5 86-12 97H13",
  "M-12 56H12L-1 72C17 70 17 97-2 97C-8 97-12 95-15 91",
  "M5 97V55L-14 85H14",
  "M12 55H-9L-11 74C-2 67 14 71 13 84C12 98-6 100-13 91",
  "M9 56C-8 58-14 76-12 86C-9 101 13 100 13 84C13 70-6 68-12 82",
  "M-13 56H13L-4 97",
  "M0 55C-15 55-15 74 0 74C17 74 17 97 0 97C-17 97-17 74 0 74C15 74 15 55 0 55Z",
  "M-9 96C8 94 14 76 12 66C9 51-13 52-13 68C-13 82 6 84 12 70",
];
/** Between the middles of two digits. */
const APART = 41;

export function ShirtNumber({ number }: { number: number }) {
  const digits = Array.from(String(number), Number);
  const draw = (stroke: string, strokeWidth: number) => (
    <g stroke={stroke} strokeWidth={strokeWidth}>
      {digits.map((digit, index) => <path key={index} d={DIGITS[digit]} transform={`translate(${(index - (digits.length - 1) / 2) * APART})`} />)}
    </g>
  );
  return <g data-number={number} fill="none" strokeLinecap="round" strokeLinejoin="round">{draw(INK, 21)}{draw("#fff", 11)}</g>;
}
