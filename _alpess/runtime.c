#define _GNU_SOURCE
#include <inttypes.h>
#include <stddef.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>

/* Literals in .rodata have the same layout as the allocated objects. */
typedef struct {
    uint64_t length;
    unsigned char bytes[];
} AlpessString;

typedef struct {
    uint64_t length;
    uint64_t items[];
} AlpessArray;

_Static_assert(offsetof(AlpessArray, items) == 8, "native array layout");

typedef struct Allocation {
    struct Allocation *next;
} Allocation;

static Allocation *allocations;

static void free_allocations(void)
{
    while (allocations != NULL) {
        Allocation *next = allocations->next;
        free(allocations);
        allocations = next;
    }
}

static _Noreturn void allocation_error(void)
{
    fputs("gēvila 4006 | 値を格納するメモリを確保できません。\n", stderr);
    exit(1);
}

static void *allocate(size_t size)
{
    if (size > SIZE_MAX - sizeof(Allocation) ||
        (allocations == NULL && atexit(free_allocations) != 0))
        allocation_error();
    Allocation *entry = malloc(sizeof(*entry) + size);
    if (entry == NULL)
        allocation_error();
    entry->next = allocations;
    allocations = entry;
    return entry + 1;
}

static void output_error(void)
{
    fputs("gēvila 4011 | 標準出力に書き込めません。\n", stderr);
    exit(1);
}

void alpess_print_integer(int64_t value)
{
    if (printf("%" PRId64 "\n", value) < 0 || fflush(stdout) == EOF)
        output_error();
}

static void print_line(const void *bytes, size_t length)
{
    if (fwrite(bytes, 1, length, stdout) != length ||
        putchar('\n') == EOF || fflush(stdout) == EOF)
        output_error();
}

void alpess_print_string(const AlpessString *text)
{
    print_line(text->bytes, text->length);
}

void alpess_print_boolean(int64_t value)
{
    print_line(value ? "jal" : "nol", 3);
}

void alpess_print_unit(void)
{
    print_line("()", 2);
}

const AlpessString *alpess_string_concat(const AlpessString *left, const AlpessString *right)
{
    if (left->length == 0)
        return right;
    if (right->length == 0)
        return left;
    if (right->length > INT64_MAX - left->length)
        allocation_error();

    uint64_t length = left->length + right->length;
    AlpessString *result = allocate(sizeof(AlpessString) + length);
    result->length = length;
    memcpy(result->bytes, left->bytes, left->length);
    memcpy(result->bytes + left->length, right->bytes, right->length);
    return result;
}

int64_t alpess_string_compare(const AlpessString *left, const AlpessString *right)
{
    size_t common = left->length < right->length ? left->length : right->length;
    /* Lexicographic order of well-formed UTF-8 bytes preserves scalar order. */
    int order = memcmp(left->bytes, right->bytes, common);
    if (order != 0)
        return order;
    return (left->length > right->length) - (left->length < right->length);
}

int64_t alpess_string_contains(const AlpessString *needle, const AlpessString *text)
{
    return needle->length == 0 ||
           memmem(text->bytes, text->length, needle->bytes, needle->length) != NULL;
}

int64_t alpess_string_bytes(const AlpessString *text)
{
    return text->length;
}

int64_t alpess_string_scalars(const AlpessString *text)
{
    int64_t count = 0;
    for (uint64_t offset = 0; offset < text->length; ++offset) {
        /* Valid UTF-8 contributes one non-continuation byte per scalar. */
        if ((text->bytes[offset] & 0xc0) != 0x80)
            ++count;
    }
    return count;
}

AlpessArray *alpess_array_new(uint64_t length)
{
    if (length > (SIZE_MAX - sizeof(AlpessArray)) / sizeof(uint64_t))
        allocation_error();
    AlpessArray *array = allocate(sizeof(AlpessArray) + length * sizeof(uint64_t));
    array->length = length;
    return array;
}

static void check_index(const AlpessArray *array, int64_t index)
{
    if (index < 0 || (uint64_t)index >= array->length) {
        fputs("gēvila 4002 | 配列の添字が範囲外です。\n", stderr);
        exit(1);
    }
}

int64_t alpess_array_length(const AlpessArray *array)
{
    return array->length;
}

uint64_t alpess_array_get(const AlpessArray *array, int64_t index)
{
    check_index(array, index);
    return array->items[index];
}

AlpessArray *alpess_array_set(const AlpessArray *before, int64_t index, uint64_t value)
{
    check_index(before, index);
    AlpessArray *after = alpess_array_new(before->length);
    memcpy(after->items, before->items, before->length * sizeof(uint64_t));
    after->items[index] = value;
    return after;
}

AlpessArray *alpess_array_append(const AlpessArray *before, uint64_t value)
{
    AlpessArray *after = alpess_array_new(before->length + 1);
    memcpy(after->items, before->items, before->length * sizeof(uint64_t));
    after->items[before->length] = value;
    return after;
}

typedef struct {
    uint64_t key;
    uint64_t value;
} DictionaryEntry;

typedef struct {
    uint64_t length;
    int string_keys;
    DictionaryEntry entries[];
} AlpessDictionary;

AlpessDictionary *alpess_dictionary_new(uint64_t capacity, int string_keys)
{
    if (capacity > (SIZE_MAX - sizeof(AlpessDictionary)) / sizeof(DictionaryEntry))
        allocation_error();
    AlpessDictionary *dictionary = allocate(sizeof(*dictionary) + capacity * sizeof(DictionaryEntry));
    dictionary->length = 0;
    dictionary->string_keys = string_keys;
    return dictionary;
}

static uint64_t dictionary_find(const AlpessDictionary *dictionary, uint64_t key)
{
    for (uint64_t index = 0; index < dictionary->length; ++index) {
        uint64_t existing = dictionary->entries[index].key;
        if (existing == key ||
            (dictionary->string_keys &&
             alpess_string_compare((const AlpessString *)(uintptr_t)existing,
                                   (const AlpessString *)(uintptr_t)key) == 0))
            return index;
    }
    return dictionary->length;
}

/* The compiler uses put only for literals with reserved capacity. */
void alpess_dictionary_put(AlpessDictionary *dictionary, uint64_t key, uint64_t value)
{
    uint64_t index = dictionary_find(dictionary, key);
    if (index == dictionary->length) {
        dictionary->entries[index].key = key;
        ++dictionary->length;
    }
    dictionary->entries[index].value = value;
}

const AlpessDictionary *alpess_dictionary_set(const AlpessDictionary *before, uint64_t key, uint64_t value)
{
    uint64_t index = dictionary_find(before, key);
    uint64_t length = before->length + (index == before->length);
    AlpessDictionary *after = alpess_dictionary_new(length, before->string_keys);
    memcpy(after->entries, before->entries, before->length * sizeof(DictionaryEntry));
    after->length = length;
    if (index == before->length)
        after->entries[index].key = key;
    after->entries[index].value = value;
    return after;
}

uint64_t alpess_dictionary_get(const AlpessDictionary *dictionary, uint64_t key)
{
    uint64_t index = dictionary_find(dictionary, key);
    if (index == dictionary->length) {
        fputs("gēvila 4002 | 辞書に指定したキーがありません。\n", stderr);
        exit(1);
    }
    return dictionary->entries[index].value;
}

int64_t alpess_dictionary_contains(uint64_t key, const AlpessDictionary *dictionary)
{
    return dictionary_find(dictionary, key) < dictionary->length;
}

int64_t alpess_dictionary_length(const AlpessDictionary *dictionary)
{
    return dictionary->length;
}

AlpessArray *alpess_dictionary_keys(const AlpessDictionary *dictionary)
{
    AlpessArray *keys = alpess_array_new(dictionary->length);
    for (uint64_t index = 0; index < dictionary->length; ++index)
        keys->items[index] = dictionary->entries[index].key;
    return keys;
}

typedef struct {
    int64_t code;
    const char *message;
} AlpessError;

typedef struct {
    uint64_t success;
    const void *payload;
} FileResult;

_Static_assert(offsetof(FileResult, payload) == 8, "native Result layout");

typedef struct {
    const AlpessString *path;
    FileResult result;
} AlpessFixture;

_Static_assert(sizeof(AlpessFixture) == 24, "native fixture table layout");
extern const AlpessFixture alpess_fixture_table[];
extern const uint64_t alpess_fixture_count;

typedef struct VirtualWrite {
    const AlpessString *path;
    const FileResult *latest;
    struct VirtualWrite *next;
} VirtualWrite;

static VirtualWrite *virtual_writes;
static const AlpessError invalid_path = {4008, "仮想ファイルには正規化された相対パスを指定してください。"};
static const AlpessError missing_file = {4011, "仮想ファイルが見つかりません。"};
static const FileResult path_denied = {0, &invalid_path};
static const FileResult not_found = {0, &missing_file};
static const FileResult write_completed = {1, NULL};

static int is_fixture_path(const AlpessString *path)
{
    size_t start = 0;
    for (size_t index = 0; index < path->length; ++index) {
        unsigned char byte = path->bytes[index];
        if (byte == '\0' || byte == '\\')
            return 0;
        if (byte != '/')
            continue;
        size_t count = index - start;
        if (count == 0 || (count <= 2 && !memcmp(path->bytes + start, "..", count)))
            return 0;
        start = index + 1;
    }
    size_t count = path->length - start;
    return count != 0 && !(count <= 2 && !memcmp(path->bytes + start, "..", count));
}

static VirtualWrite *find_virtual_write(const AlpessString *path)
{
    for (VirtualWrite *write = virtual_writes; write != NULL; write = write->next)
        if (alpess_string_compare(path, write->path) == 0)
            return write;
    return NULL;
}

const FileResult *alpess_file_read(const AlpessString *path)
{
    if (!is_fixture_path(path))
        return &path_denied;
    const VirtualWrite *write = find_virtual_write(path);
    if (write != NULL)
        return write->latest;
    for (uint64_t index = 0; index < alpess_fixture_count; ++index) {
        const AlpessFixture *file = &alpess_fixture_table[index];
        if (alpess_string_compare(path, file->path) == 0)
            return &file->result;
    }
    return &not_found;
}

const FileResult *alpess_file_write(const AlpessString *path, const AlpessString *text)
{
    if (!is_fixture_path(path))
        return &path_denied;
    FileResult *snapshot = allocate(sizeof(*snapshot));
    *snapshot = (FileResult){1, text};
    VirtualWrite *write = find_virtual_write(path);
    if (write == NULL) {
        write = allocate(sizeof(*write));
        write->path = path;
        write->next = virtual_writes;
        virtual_writes = write;
    }
    /* Keep earlier read results intact when the virtual file changes. */
    write->latest = snapshot;
    return &write_completed;
}

int64_t alpess_error_code(const AlpessError *error)
{
    return error->code;
}

const AlpessString *alpess_error_message(const AlpessError *error)
{
    size_t length = strlen(error->message);
    AlpessString *message = allocate(sizeof(*message) + length);
    message->length = length;
    memcpy(message->bytes, error->message, length);
    return message;
}

void alpess_integer_overflow(void)
{
    fputs("gēvila 4003 | 整数演算が範囲を超えました。\n", stderr);
    exit(1);
}

void alpess_zero_step(void)
{
    fputs("gēvila 4002 | 範囲の歩幅は0以外にしてください。\n", stderr);
    exit(1);
}
