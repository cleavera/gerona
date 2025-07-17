interface SpiedMethod<T extends (...args: any[]) => any> {
  called: boolean;
  calls: Parameters<T>[];
  returns(value: ReturnType<T>): void;
  throws(value: Error): void;
}

interface SpiedAsyncMethod<T extends (...args: any[]) => Promise<any>> {
  called: boolean;
  calls: Parameters<T>[];
  resolves(value: Awaited<ReturnType<T>>): void;
  rejects(error: any): void;
}

export type Mock<T> = {
  [P in keyof T]:
    T[P] extends (...args: any[]) => infer R
      ? R extends Promise<any>
        ? T[P] extends (...args: any[]) => Promise<any>
          ? T[P] & SpiedAsyncMethod<T[P]>
          : never
        : T[P] extends (...args: any[]) => any
          ? T[P] & SpiedMethod<T[P]>
          : never
      : T[P];
};

export function spy<TFunction extends (...args: any[]) => any>(): SpiedMethod<TFunction> & TFunction {
    let configuredReturnValue: ReturnType<TFunction> | undefined;
    let configuredThrowValue: Error | undefined;

    const spyFn: TFunction & SpiedMethod<TFunction> = ((...args: Parameters<TFunction>) => {
        (spyFn as any).called = true;
        (spyFn as any).calls.push(args);

        if (configuredThrowValue) {
            throw configuredThrowValue;
        }

        if (configuredReturnValue !== undefined || (typeof configuredReturnValue === 'undefined' && typeof configuredThrowValue === 'undefined')) {
            return configuredReturnValue as ReturnType<TFunction>;
        }

        return undefined as ReturnType<TFunction>;
    }) as TFunction & SpiedMethod<TFunction>;

    spyFn.returns = (value: ReturnType<TFunction>) => {
        configuredReturnValue = value;
        configuredThrowValue = undefined;
    };

    spyFn.throws = (value: Error) => {
        configuredThrowValue = value;
        configuredReturnValue = undefined;
    };

    Object.defineProperty(spyFn, 'called', {
        value: false,
        writable: true,
        configurable: true
    });

    Object.defineProperty(spyFn, 'calls', {
        value: [],
        writable: true,
        configurable: true
    });

    return spyFn;
}

export function asyncSpy<TFunction extends (...args: any[]) => Promise<any>>(): SpiedAsyncMethod<TFunction> & TFunction {
    type PromiseReturnType = globalThis.ReturnType<TFunction>;
    type ResolvedValue = Awaited<PromiseReturnType>;
    type ParamsType = Parameters<TFunction>;

    let configuredPromise: PromiseReturnType | undefined;

    const spyFn: TFunction & SpiedAsyncMethod<TFunction> = (async (...args: ParamsType) => {
        (spyFn as any).called = true;
        (spyFn as any).calls.push(args);

        if (configuredPromise) {
            return await configuredPromise;
        }

        return Promise.resolve(undefined) as PromiseReturnType;
    }) as TFunction & SpiedAsyncMethod<TFunction>;

    spyFn.resolves = (value: ResolvedValue) => {
        configuredPromise = Promise.resolve(value) as PromiseReturnType;
    };

    spyFn.rejects = (error: any) => {
        configuredPromise = Promise.reject(error) as PromiseReturnType;
    };

    Object.defineProperty(spyFn, 'called', {
        value: false,
        writable: true,
        configurable: true
    });

    Object.defineProperty(spyFn, 'calls', {
        value: [],
        writable: true,
        configurable: true
    });

    return spyFn;
}
