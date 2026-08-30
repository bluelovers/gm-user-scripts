
export type IFnValueTransform<T, R = T> = (value: T) => R;

export type IValueOrFnValueTransform<T, R = T> = T | IFnValueTransform<T, R>;
