const externalProtocol = /^[a-z][a-z\d+.-]*:/i;

export function withBasePath(path: string, base = import.meta.env.BASE_URL) {
  if (!path || path.startsWith('#') || path.startsWith('//') || externalProtocol.test(path)) return path;
  const normalizedBase = `/${base.replace(/^\/+|\/+$/g, '')}`;
  const prefix = normalizedBase === '/' ? '' : normalizedBase;
  return `${prefix}/${path.replace(/^\/+/, '')}`;
}

export function withoutBasePath(path: string, base = import.meta.env.BASE_URL) {
  const normalizedBase = withBasePath('/', base).replace(/\/$/, '');
  return normalizedBase && path.startsWith(normalizedBase)
    ? path.slice(normalizedBase.length) || '/'
    : path;
}
