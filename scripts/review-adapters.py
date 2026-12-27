"""List local DXGI adapter numbers for DirectML verification. No hardware identifiers saved."""
import ctypes as c
import uuid

ptr = c.c_void_p
uint = c.c_uint32
hr = c.c_long


class Desc(c.Structure):
    _fields_ = [('description', c.c_wchar * 128), ('vendor', uint), ('device', uint),
                ('subsys', uint), ('rev', uint), ('dedicated', c.c_size_t),
                ('system', c.c_size_t), ('shared', c.c_size_t), ('luid', c.c_uint64)]


def method(obj, slot, result, *args):
    addr = c.cast(obj, c.POINTER(c.POINTER(ptr)))[0][slot]
    return c.WINFUNCTYPE(result, ptr, *args)(addr)


def release(obj):
    method(obj, 2, uint)(obj)


def adapters():
    factory = ptr()
    iid = uuid.UUID('7b7166ec-21c7-44ae-b21a-c9ae321ae369').bytes_le
    create = c.WinDLL('dxgi').CreateDXGIFactory
    create.argtypes = [ptr, c.POINTER(ptr)]
    create.restype = hr
    if create(iid, c.byref(factory)):
        raise OSError('DXGI factory unavailable')
    try:
        enum = method(factory, 7, hr, uint, c.POINTER(ptr))
        for index in range(32):
            device = ptr()
            code = enum(factory, index, c.byref(device))
            if code & 0xffffffff == 0x887A0002:
                break
            if code:
                raise OSError('Adapter enumeration failed')
            try:
                desc = Desc()
                if method(device, 8, hr, c.POINTER(Desc))(device, c.byref(desc)):
                    raise OSError('Adapter description unavailable')
                print(index,desc.description)
            finally:
                release(device)
    finally:
        release(factory)


if __name__=='__main__':
    adapters()
