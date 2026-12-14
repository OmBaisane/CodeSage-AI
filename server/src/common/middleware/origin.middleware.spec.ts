import { describe, expect, it, vi } from 'vitest';
import type { NextFunction, Request, Response } from 'express';
import { createOriginMiddleware } from './origin.middleware.js';

describe('createOriginMiddleware', () => {
  const middleware = createOriginMiddleware('http://localhost:3000');

  function execute(method: string, headers: Record<string, string> = {}) {
    const req = {
      method,
      get: (name: string) => headers[name.toLowerCase()],
    } as Request;

    const status = vi.fn().mockReturnThis();
    const json = vi.fn().mockReturnThis();

    const res = {
      status,
      json,
    } as unknown as Response;

    const next = vi.fn() as NextFunction;

    middleware(req, res, next);

    return { status, json, next };
  }

  it('allows requests from the trusted origin', () => {
    const { next, status } = execute('POST', {
      origin: 'http://localhost:3000',
    });

    expect(next).toHaveBeenCalledOnce();
    expect(status).not.toHaveBeenCalled();
  });

  it('rejects requests from an untrusted origin', () => {
    const { next, status, json } = execute('POST', {
      origin: 'http://localhost:4000',
    });

    expect(status).toHaveBeenCalledWith(403);
    expect(json).toHaveBeenCalledOnce();
    expect(next).not.toHaveBeenCalled();
  });

  it('rejects requests without an origin', () => {
    const { next, status } = execute('POST');

    expect(status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });

  it('allows cross-site requests from the trusted origin', () => {
    const { next, status } = execute('POST', {
      origin: 'http://localhost:3000',
      'sec-fetch-site': 'cross-site',
    });

    expect(next).toHaveBeenCalledOnce();
    expect(status).not.toHaveBeenCalled();
  });

  it('allows GET requests without origin verification', () => {
    const { next, status } = execute('GET');

    expect(next).toHaveBeenCalledOnce();
    expect(status).not.toHaveBeenCalled();
  });

  it('allows OPTIONS preflight requests', () => {
    const { next, status } = execute('OPTIONS');

    expect(next).toHaveBeenCalledOnce();
    expect(status).not.toHaveBeenCalled();
  });
});
