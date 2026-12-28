/**
 * A form field nobody has filled in has the value undefined, and React takes
 * that as "this box looks after itself", then warns once a value arrives. Show
 * it as empty instead. The form still holds undefined, so what's saved is the
 * same.
 */
export function keepControlled<T extends { value?: unknown; defaultValue?: unknown }>(props: T): T {
  const unfilled = "value" in props && props.value == null && props.defaultValue === undefined;
  return unfilled ? { ...props, value: "" } : props;
}
