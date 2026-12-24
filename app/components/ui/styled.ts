/**
 * A Base UI part's props, with a plain-string className. Without `ref`: preact/compat's types don't agree with Base UI's
 * on which element a part's ref is to. A part that needs one (Input) declares its own.
 */
export type Styled<P> = Omit<P, "className" | "ref"> & { className?: string };
