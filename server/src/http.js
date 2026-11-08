// Erro com status HTTP, convertido em resposta JSON pelo errorHandler.
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export function errorHandler(err, req, res, _next) {
  if (err instanceof HttpError) return res.status(err.status).json({ message: err.message });
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ message: 'JSON inválido' });
  console.error(err);
  res.status(500).json({ message: 'Erro interno do servidor' });
}

// Converte um documento do MongoDB no formato que a tela espera (id em vez de _id).
export function toClient(doc) {
  if (!doc) return doc;
  const { _id, __v, ...rest } = doc;
  return { id: String(_id), ...rest };
}
