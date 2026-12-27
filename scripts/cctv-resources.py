"""Read working sets and CPU time only for this Windows test process and its descendants."""
import ctypes as c
from ctypes import wintypes as w
import json
import os
import sys

kernel = c.WinDLL('kernel32', use_last_error=True)
psapi = c.WinDLL('psapi', use_last_error=True)


class Entry(c.Structure):
    _fields_ = [('dwSize', w.DWORD), ('cntUsage', w.DWORD), ('pid', w.DWORD),
                ('heap', c.c_size_t), ('module', w.DWORD), ('threads', w.DWORD),
                ('parent', w.DWORD), ('priority', w.LONG), ('flags', w.DWORD),
                ('exe', w.WCHAR * 260)]


class Memory(c.Structure):
    _fields_ = [('cb', w.DWORD), ('faults', w.DWORD), ('peak', c.c_size_t),
                ('working', c.c_size_t), ('other', c.c_size_t * 6)]


def api(dll, name, result, *args):
    fn = getattr(dll, name)
    fn.argtypes, fn.restype = args, result
    return fn


snapshot = api(kernel, 'CreateToolhelp32Snapshot', w.HANDLE, w.DWORD, w.DWORD)
first = api(kernel, 'Process32FirstW', w.BOOL, w.HANDLE, c.POINTER(Entry))
next_entry = api(kernel, 'Process32NextW', w.BOOL, w.HANDLE, c.POINTER(Entry))
open_process = api(kernel, 'OpenProcess', w.HANDLE, w.DWORD, w.BOOL, w.DWORD)
close = api(kernel, 'CloseHandle', w.BOOL, w.HANDLE)
memory = api(psapi, 'GetProcessMemoryInfo', w.BOOL, w.HANDLE, c.POINTER(Memory), w.DWORD)
times = api(kernel, 'GetProcessTimes', w.BOOL, w.HANDLE, *([c.POINTER(w.FILETIME)] * 4))


def tree(root):
    snap = snapshot(2, 0)  # TH32CS_SNAPPROCESS
    if snap == w.HANDLE(-1).value:
        raise c.WinError(c.get_last_error())
    try:
        item = Entry()
        item.dwSize = c.sizeof(item)
        parents = {}
        ok = first(snap, c.byref(item))
        while ok:
            parents[item.pid] = item.parent
            ok = next_entry(snap, c.byref(item))
        if c.get_last_error() != 18:  # ERROR_NO_MORE_FILES
            raise c.WinError(c.get_last_error())
    finally:
        close(snap)
    if root != parents.get(os.getpid()):
        raise RuntimeError('Expected the launching test process')
    found = {root}
    while True:
        new = {p for p, parent in parents.items() if parent in found and p != os.getpid()} - found
        if not new:
            return found
        found.update(new)


def ticks(value):
    return (value.dwHighDateTime << 32) + value.dwLowDateTime


def sample(pid):
    handle = open_process(0x1000, False, pid)  # PROCESS_QUERY_LIMITED_INFORMATION
    if not handle:
        if c.get_last_error() == 87:  # exited after enumeration
            return None
        raise c.WinError(c.get_last_error())
    try:
        m = Memory()
        m.cb = c.sizeof(m)
        t = [w.FILETIME() for _ in range(4)]
        if not times(handle, *(c.byref(v) for v in t)):
            raise c.WinError(c.get_last_error())
        if ticks(t[1]):
            return None
        if not memory(handle, c.byref(m), m.cb):
            raise c.WinError(c.get_last_error())
        return dict(ProcessId=pid, WorkingSetSize=m.working, KernelModeTime=ticks(t[2]),
                    UserModeTime=ticks(t[3]))
    finally:
        close(handle)


if __name__ == '__main__':
    root_pid = int(sys.argv[1])
    rows = [r for pid in tree(root_pid) if (r := sample(pid)) is not None]
    if not any(r['ProcessId']==root_pid and r['WorkingSetSize'] > 0 for r in rows):
        raise RuntimeError('No test process sample')
    print(json.dumps(rows))
