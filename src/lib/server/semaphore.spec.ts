import { describe, expect, it } from "vitest";
import { createSemaphore } from "./semaphore";

const never = new AbortController().signal;

describe("createSemaphore", () => {
  it("queues past the limit and hands slots over in order", async () => {
    const semaphore = createSemaphore({ limit: 1, maxQueue: 2, timeoutMs: 1000 });
    await semaphore.acquire(never);
    const order: number[] = [];
    const second = semaphore.acquire(never).then(() => order.push(2));
    const third = semaphore.acquire(never).then(() => order.push(3));
    await expect(semaphore.acquire(never)).rejects.toThrow("Queue is full");

    semaphore.release();
    await second;
    semaphore.release();
    await third;
    expect(order).toEqual([2, 3]);
  });

  it("rejects when the queue is full", async () => {
    const semaphore = createSemaphore({ limit: 1, maxQueue: 0, timeoutMs: 1000 });
    await semaphore.acquire(never);
    await expect(semaphore.acquire(never)).rejects.toThrow("Queue is full");
  });

  it("rejects a signal that is already aborted without taking a slot", async () => {
    const semaphore = createSemaphore({ limit: 1, maxQueue: 0, timeoutMs: 1000 });
    await expect(semaphore.acquire(AbortSignal.abort())).rejects.toThrow("aborted");
    await semaphore.acquire(never);
    await expect(semaphore.acquire(AbortSignal.abort())).rejects.toThrow("aborted");

    semaphore.release();
    await expect(semaphore.acquire(never)).resolves.toBeUndefined();
  });

  it("leaves the queue on timeout or abort without leaking a slot", async () => {
    const semaphore = createSemaphore({ limit: 1, maxQueue: 1, timeoutMs: 20 });
    await semaphore.acquire(never);
    await expect(semaphore.acquire(never)).rejects.toThrow("timeout");

    const controller = new AbortController();
    const aborted = semaphore.acquire(controller.signal);
    controller.abort();
    await expect(aborted).rejects.toThrow("aborted");

    semaphore.release();
    await expect(semaphore.acquire(never)).resolves.toBeUndefined();
  });
});
