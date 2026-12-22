import type { ReactNode } from "react";

/*
 * 떠난 화면도 숨겨진 채 남아서 같은 이름의 입력칸이 여러 개 있을 수 있다.
 * 이름표가 엉뚱한 칸을 가리키지 않도록, 폼마다 useId()로 만든 form 값을 id 앞에 붙인다.
 */

/** 이름표, 입력칸, 안내 또는 오류 문구 */
export function FormField({
  form,
  name,
  label,
  hint,
  error,
  children,
}: {
  form: string;
  name: string;
  label: string;
  hint?: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <div>
      <label htmlFor={`${form}-${name}`} className="mb-2 block text-[0.9375rem] font-medium">
        {label}
      </label>
      {children}
      {(error || hint) && (
        <p
          id={`${form}-${name}-note`}
          className={`mt-1.5 text-sm ${error ? "font-medium text-oxblood" : "text-ash"}`}
        >
          {error || hint}
        </p>
      )}
    </div>
  );
}

/** FormField 안에 넣는 입력칸의 공통 속성 */
export const fieldProps = (form: string, name: string, error?: string, hasHint = false) => ({
  id: `${form}-${name}`,
  name,
  className: "field",
  "aria-invalid": error ? true : undefined,
  "aria-describedby": error || hasHint ? `${form}-${name}-note` : undefined,
});

/** 오류가 있는 첫 입력칸으로 옮긴다. */
export function focusFirstError(form: HTMLFormElement, errors: object) {
  const first = Array.from(form.elements).find(
    (el) =>
      el instanceof HTMLElement && (el.dataset.field ?? el.getAttribute("name") ?? "") in errors,
  );
  if (first instanceof HTMLElement) first.focus();
}
