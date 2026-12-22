class ListNode<K, V> {
  key: K;
  value: V;
  prev: ListNode<K, V> = this;
  next: ListNode<K, V> = this;

  constructor(key: K, value: V) {
    this.key = key;
    this.value = value;
  }
}

export class LRUCache<K, V> {
  private readonly map = new Map<K, ListNode<K, V>>();
  private readonly capacity: number;
  private readonly head = new ListNode<K, V>(undefined as K, undefined as V);
  private readonly tail = new ListNode<K, V>(undefined as K, undefined as V);

  constructor(capacity: number) {
    if (!Number.isInteger(capacity) || capacity < 1) {
      throw new RangeError('Capacity must be a positive integer');
    }
    this.capacity = capacity;
    this.head.next = this.tail;
    this.tail.prev = this.head;
  }

  get(key: K): V | undefined {
    const node = this.map.get(key);
    if (!node) return undefined;

    this.unlink(node);
    this.addToFront(node);
    return node.value;
  }

  set(key: K, value: V): void {
    const existing = this.map.get(key);
    if (existing) {
      existing.value = value;
      this.unlink(existing);
      this.addToFront(existing);
      return;
    }

    if (this.map.size >= this.capacity) {
      const oldest = this.tail.prev;
      this.unlink(oldest);
      this.map.delete(oldest.key);
    }

    const node = new ListNode(key, value);
    this.map.set(key, node);
    this.addToFront(node);
  }

  private unlink(node: ListNode<K, V>): void {
    node.prev.next = node.next;
    node.next.prev = node.prev;
  }

  private addToFront(node: ListNode<K, V>): void {
    node.prev = this.head;
    node.next = this.head.next;
    this.head.next.prev = node;
    this.head.next = node;
  }
}