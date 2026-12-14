#define _DARWIN_C_SOURCE 1
#define _POSIX_C_SOURCE 200809L
#ifndef __APPLE__
#define _GNU_SOURCE 1
#endif
#include <dirent.h>
#include <errno.h>
#include <fcntl.h>
#include <stdint.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#include <unistd.h>
#include <zlib.h>

#ifndef O_NOFOLLOW
#error "archive-helper requires O_NOFOLLOW"
#endif
#ifndef O_CLOEXEC
#error "archive-helper requires O_CLOEXEC"
#endif

enum { MAX_ENTRIES = 10000 };
static const size_t MAX_ARCHIVE = 64u * 1024u * 1024u;
static const size_t MAX_TAR = 256u * 1024u * 1024u;
static const size_t MAX_ENTRY = 32u * 1024u * 1024u;
static const size_t MAX_TOTAL = 192u * 1024u * 1024u;

typedef struct { uint32_t h[8]; uint64_t bits; unsigned char block[64]; size_t used; } Sha;
static uint32_t rotr(uint32_t x, unsigned n) { return (x >> n) | (x << (32 - n)); }
static void sha_block(Sha *s, const unsigned char *p) {
  static const uint32_t k[64] = {
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2 };
  uint32_t w[64], a=s->h[0],b=s->h[1],c=s->h[2],d=s->h[3],e=s->h[4],f=s->h[5],g=s->h[6],h=s->h[7];
  for (int i=0;i<16;i++) w[i]=((uint32_t)p[i*4]<<24)|((uint32_t)p[i*4+1]<<16)|((uint32_t)p[i*4+2]<<8)|p[i*4+3];
  for (int i=16;i<64;i++) { uint32_t x=w[i-15],y=w[i-2]; w[i]=(rotr(x,7)^rotr(x,18)^(x>>3))+w[i-16]+(rotr(y,17)^rotr(y,19)^(y>>10))+w[i-7]; }
  for (int i=0;i<64;i++) { uint32_t s1=rotr(e,6)^rotr(e,11)^rotr(e,25), ch=(e&f)^(~e&g), t1=h+s1+ch+k[i]+w[i], s0=rotr(a,2)^rotr(a,13)^rotr(a,22), maj=(a&b)^(a&c)^(b&c), t2=s0+maj; h=g;g=f;f=e;e=d+t1;d=c;c=b;b=a;a=t1+t2; }
  s->h[0]+=a;s->h[1]+=b;s->h[2]+=c;s->h[3]+=d;s->h[4]+=e;s->h[5]+=f;s->h[6]+=g;s->h[7]+=h;
}
static void sha_init(Sha *s) { const uint32_t h[8]={0x6a09e667,0xbb67ae85,0x3c6ef372,0xa54ff53a,0x510e527f,0x9b05688c,0x1f83d9ab,0x5be0cd19}; memcpy(s->h,h,sizeof h);s->bits=0;s->used=0; }
static void sha_add(Sha *s,const void *vp,size_t n) { const unsigned char *p=vp;s->bits+=(uint64_t)n*8;while(n){size_t take=64-s->used;if(take>n)take=n;memcpy(s->block+s->used,p,take);s->used+=take;p+=take;n-=take;if(s->used==64){sha_block(s,s->block);s->used=0;}} }
static void sha_end(Sha *s,unsigned char out[32]) { uint64_t bits=s->bits;s->block[s->used++]=0x80;if(s->used>56){memset(s->block+s->used,0,64-s->used);sha_block(s,s->block);s->used=0;}memset(s->block+s->used,0,56-s->used);for(int i=0;i<8;i++)s->block[63-i]=(unsigned char)(bits>>(i*8));sha_block(s,s->block);for(int i=0;i<8;i++)for(int j=0;j<4;j++)out[i*4+j]=(unsigned char)(s->h[i]>>(24-j*8)); }
static void hex(const unsigned char *p,size_t n,char *out){static const char x[]="0123456789abcdef";for(size_t i=0;i<n;i++){out[i*2]=x[p[i]>>4];out[i*2+1]=x[p[i]&15];}out[n*2]=0;}

static int fail(const char *message) { fprintf(stderr,"%s\n",message); return 1; }
static int same_stat(const struct stat *a,const struct stat *b) {
  return a->st_dev==b->st_dev && a->st_ino==b->st_ino && a->st_mode==b->st_mode && a->st_size==b->st_size
#ifdef __APPLE__
    && a->st_mtimespec.tv_sec==b->st_mtimespec.tv_sec && a->st_mtimespec.tv_nsec==b->st_mtimespec.tv_nsec && a->st_ctimespec.tv_sec==b->st_ctimespec.tv_sec && a->st_ctimespec.tv_nsec==b->st_ctimespec.tv_nsec
#else
    && a->st_mtim.tv_sec==b->st_mtim.tv_sec && a->st_mtim.tv_nsec==b->st_mtim.tv_nsec && a->st_ctim.tv_sec==b->st_ctim.tv_sec && a->st_ctim.tv_nsec==b->st_ctim.tv_nsec
#endif
  ;
}
static int valid_leaf(const char *s){return *s && strcmp(s,".") && strcmp(s,"..") && !strchr(s,'/') && !strchr(s,'\\');}
static int open_absolute_dir(const char *path) {
  if (!path || path[0]!='/') { errno=EINVAL; return -1; }
  int fd=open("/",O_RDONLY|O_DIRECTORY|O_CLOEXEC); if(fd<0)return -1;
  char *copy=strdup(path),*save=NULL,*part=strtok_r(copy,"/",&save);int first=1;
  while(part){if(!valid_leaf(part)){close(fd);free(copy);errno=EINVAL;return -1;}int flags=O_RDONLY|O_DIRECTORY|O_CLOEXEC|O_NOFOLLOW;
#ifdef __APPLE__
    if(first && (!strcmp(part,"var")||!strcmp(part,"tmp"))) flags &= ~O_NOFOLLOW;
#endif
    int next=openat(fd,part,flags);close(fd);if(next<0){free(copy);return -1;}fd=next;part=strtok_r(NULL,"/",&save);first=0;}
  free(copy);return fd;
}
static int write_all(int fd,const void *vp,size_t n){const unsigned char*p=vp;while(n){ssize_t w=write(fd,p,n);if(w<0){if(errno==EINTR)continue;return -1;}p+=w;n-=(size_t)w;}return 0;}
static int read_all_fd(int fd,unsigned char **out,size_t *length,size_t cap){size_t used=0,size=cap<8192?cap:8192;unsigned char*b=malloc(size?size:1);if(!b)return -1;for(;;){if(used==size){if(size>=cap){unsigned char extra;ssize_t r=read(fd,&extra,1);if(r<0&&errno==EINTR)continue;if(r==0)break;free(b);errno=EFBIG;return -1;}size*=2;if(size>cap)size=cap;unsigned char*n=realloc(b,size);if(!n){free(b);return -1;}b=n;}ssize_t r=read(fd,b+used,size-used);if(r<0){if(errno==EINTR)continue;free(b);return -1;}if(!r)break;used+=(size_t)r;}*out=b;*length=used;return 0;}
static int file_mode_ok(mode_t m){return m==0600||m==0644||m==0755;}
static int dir_mode_ok(mode_t m){return m==0700||m==0755;}
static int valid_utf8(const unsigned char*s,size_t length){size_t at=0;while(at<length){if(s[at]<0x80){at++;continue;}int n;uint32_t v,min;if((s[at]&0xe0)==0xc0){n=1;v=s[at]&0x1f;min=0x80;}else if((s[at]&0xf0)==0xe0){n=2;v=s[at]&0x0f;min=0x800;}else if((s[at]&0xf8)==0xf0){n=3;v=s[at]&7;min=0x10000;}else return 0;if(at+(size_t)n>=length)return 0;at++;for(int i=0;i<n;i++){if((s[at+i]&0xc0)!=0x80)return 0;v=(v<<6)|(s[at+i]&0x3f);}if(v<min||(v>=0xd800&&v<=0xdfff)||v>0x10ffff)return 0;at+=(size_t)n;}return 1;}
static void json_string(const char*s){putchar('"');for(const unsigned char*p=(const unsigned char*)s;*p;p++){if(*p=='"'||*p=='\\'){putchar('\\');putchar(*p);}else if(*p<0x20)printf("\\u%04x",*p);else putchar(*p);}putchar('"');}

typedef struct { char *path; char type; mode_t mode; unsigned char *data; size_t size; int owns_data; char digest[65]; } Entry;
typedef struct { Entry *items; size_t count,capacity,total; } Entries;
static char detail[256];
static void free_entries(Entries *e){for(size_t i=0;i<e->count;i++){free(e->items[i].path);if(e->items[i].owns_data)free(e->items[i].data);}free(e->items);}
static int add_entry(Entries*e,Entry item){if(e->count>=MAX_ENTRIES){errno=EFBIG;return -1;}if(e->count==e->capacity){size_t n=e->capacity?e->capacity*2:32;Entry*p=realloc(e->items,n*sizeof *p);if(!p)return -1;e->items=p;e->capacity=n;}e->items[e->count++]=item;return 0;}
static int entry_cmp(const void*a,const void*b){return strcmp(((const Entry*)a)->path,((const Entry*)b)->path);}
static int collect(int dirfd,const char *prefix,Entries *entries){
  struct stat before,after;if(fstat(dirfd,&before)<0)return -1;int copy=dup(dirfd);if(copy<0)return -1;DIR*d=fdopendir(copy);if(!d){close(copy);return -1;}struct dirent*de;
  while((de=readdir(d))){if(!strcmp(de->d_name,".")||!strcmp(de->d_name,".."))continue;if(!valid_leaf(de->d_name)){closedir(d);errno=EINVAL;return -1;}size_t plen=strlen(prefix),nlen=strlen(de->d_name),length=plen+(plen?1:0)+nlen;if(length>100){closedir(d);errno=ENAMETOOLONG;return -1;}char*path=malloc(length+1);if(!path){closedir(d);return -1;}snprintf(path,length+1,"%s%s%s",prefix,plen?"/":"",de->d_name);
    if(!valid_utf8((const unsigned char*)path,strlen(path))){free(path);closedir(d);errno=EILSEQ;return -1;}struct stat named,opened;if(fstatat(dirfd,de->d_name,&named,AT_SYMLINK_NOFOLLOW)<0){free(path);closedir(d);return -1;}Entry item={.path=path,.mode=named.st_mode&0777};
    if(S_ISDIR(named.st_mode)){if(!dir_mode_ok(named.st_mode&0777)){free(path);closedir(d);errno=EPERM;return -1;}int child=openat(dirfd,de->d_name,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);if(child<0||fstat(child,&opened)<0||named.st_dev!=opened.st_dev||named.st_ino!=opened.st_ino){if(child>=0)close(child);free(path);closedir(d);errno=ESTALE;return -1;}item.type='5';if(add_entry(entries,item)<0||collect(child,path,entries)<0){close(child);closedir(d);return -1;}if(fstatat(dirfd,de->d_name,&after,AT_SYMLINK_NOFOLLOW)<0||!same_stat(&named,&after)){close(child);closedir(d);errno=ESTALE;return -1;}close(child);
    }else if(S_ISREG(named.st_mode)){if(!file_mode_ok(named.st_mode&0777)||named.st_size<0||(size_t)named.st_size>MAX_ENTRY||entries->total+(size_t)named.st_size>MAX_TOTAL){free(path);closedir(d);errno=EFBIG;return -1;}int file=openat(dirfd,de->d_name,O_RDONLY|O_NOFOLLOW|O_CLOEXEC);if(file<0||fstat(file,&opened)<0||!same_stat(&named,&opened)){if(file>=0)close(file);free(path);closedir(d);errno=ESTALE;return -1;}item.type='0';item.owns_data=1;if(read_all_fd(file,&item.data,&item.size,MAX_ENTRY)<0||fstat(file,&after)<0||!same_stat(&opened,&after)||item.size!=(size_t)opened.st_size){close(file);free(item.data);free(path);closedir(d);errno=ESTALE;return -1;}close(file);Sha sh;unsigned char dig[32];sha_init(&sh);sha_add(&sh,item.data,item.size);sha_end(&sh,dig);hex(dig,32,item.digest);entries->total+=item.size;if(add_entry(entries,item)<0){free(item.data);free(path);closedir(d);return -1;}
    }else{snprintf(detail,sizeof detail,"archive source contains %s: %s",S_ISLNK(named.st_mode)?"symlink":"unsupported entry",path);free(path);closedir(d);errno=EINVAL;return -1;}
  }
  if(closedir(d)<0||fstat(dirfd,&after)<0||!same_stat(&before,&after)){errno=ESTALE;return -1;}return 0;
}
static void put_octal(unsigned char*h,size_t off,size_t width,uint64_t value){char b[32];snprintf(b,sizeof b,"%0*llo",(int)width-1,(unsigned long long)value);memcpy(h+off,b,width-1);h[off+width-1]=0;}
static void tar_header(unsigned char h[512],const Entry*e){memset(h,0,512);memcpy(h,e->path,strlen(e->path));put_octal(h,100,8,e->mode);put_octal(h,108,8,0);put_octal(h,116,8,0);put_octal(h,124,12,e->size);put_octal(h,136,12,0);memset(h+148,' ',8);h[156]=(unsigned char)e->type;memcpy(h+257,"ustar\0",6);memcpy(h+263,"00",2);unsigned sum=0;for(int i=0;i<512;i++)sum+=h[i];put_octal(h,148,8,sum);}
static int gzip_to_fd(int fd,const unsigned char *data,size_t length,char digest[65]){z_stream z={0};if(deflateInit2(&z,Z_BEST_COMPRESSION,Z_DEFLATED,15+16,8,Z_DEFAULT_STRATEGY)!=Z_OK)return -1;Sha sh;sha_init(&sh);unsigned char out[65536];size_t total=0;z.next_in=(Bytef*)data;z.avail_in=(uInt)length;int rc;do{z.next_out=out;z.avail_out=sizeof out;rc=deflate(&z,Z_FINISH);size_t n=sizeof out-z.avail_out;if(n>MAX_ARCHIVE-total||write_all(fd,out,n)<0){deflateEnd(&z);errno=EFBIG;return -1;}total+=n;sha_add(&sh,out,n);}while(rc==Z_OK);deflateEnd(&z);if(rc!=Z_STREAM_END)return -1;unsigned char d[32];sha_end(&sh,d);hex(d,32,digest);return 0;}
static int command_create(const char*source_parent,const char*source_leaf,const char*out_parent,const char*out_leaf){if(!valid_leaf(source_leaf)||!valid_leaf(out_leaf))return fail("invalid archive path argument");int sp=open_absolute_dir(source_parent);if(sp<0)return fail("archive source parent is unsafe");int root=openat(sp,source_leaf,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);close(sp);if(root<0)return fail("tree root must be a real directory");Entries e={0};detail[0]=0;if(collect(root,"",&e)<0){close(root);free_entries(&e);return fail(detail[0]?detail:"archive source changed or violates archive limits");}close(root);qsort(e.items,e.count,sizeof *e.items,entry_cmp);
  size_t tarlen=1024;for(size_t i=0;i<e.count;i++){size_t padded=(e.items[i].size+511)/512*512;if(tarlen>MAX_TAR-512-padded){free_entries(&e);return fail("archive exceeds expanded size limit");}tarlen+=512+padded;}unsigned char*tar=calloc(1,tarlen);if(!tar){free_entries(&e);return fail("archive allocation failed");}size_t off=0;for(size_t i=0;i<e.count;i++){tar_header(tar+off,&e.items[i]);off+=512;memcpy(tar+off,e.items[i].data,e.items[i].size);off+=(e.items[i].size+511)/512*512;}
  int op=open_absolute_dir(out_parent);if(op<0){free(tar);free_entries(&e);return fail("archive output parent is unsafe");}int out=openat(op,out_leaf,O_WRONLY|O_CREAT|O_EXCL|O_NOFOLLOW|O_CLOEXEC,0600);if(out<0){int saved=errno;close(op);free(tar);free_entries(&e);return fail(saved==EEXIST?"archive output already exists":"archive output is unsafe");}struct stat a,b,named;int have_a=fstat(out,&a)==0;if(!have_a||!S_ISREG(a.st_mode)){close(out);if(have_a&&fstatat(op,out_leaf,&named,AT_SYMLINK_NOFOLLOW)==0&&named.st_dev==a.st_dev&&named.st_ino==a.st_ino)unlinkat(op,out_leaf,0);close(op);free(tar);free_entries(&e);return fail("archive output is unsafe");}char digest[65];int ok=gzip_to_fd(out,tar,tarlen,digest)==0&&fsync(out)==0&&fstat(out,&b)==0&&a.st_dev==b.st_dev&&a.st_ino==b.st_ino&&fstatat(op,out_leaf,&named,AT_SYMLINK_NOFOLLOW)==0&&a.st_dev==named.st_dev&&a.st_ino==named.st_ino;close(out);if(!ok&&fstatat(op,out_leaf,&named,AT_SYMLINK_NOFOLLOW)==0&&named.st_dev==a.st_dev&&named.st_ino==a.st_ino)unlinkat(op,out_leaf,0);close(op);free(tar);if(!ok){free_entries(&e);return fail("archive write failed");}
  printf("{\"sha256\":\"%s\",\"manifest\":[",digest);for(size_t i=0;i<e.count;i++){if(i)putchar(',');printf("{\"path\":");json_string(e.items[i].path);printf(",\"type\":\"%s\",\"mode\":%u",e.items[i].type=='5'?"directory":"file",e.items[i].mode);if(e.items[i].type=='0')printf(",\"size\":%zu,\"sha256\":\"%s\"",e.items[i].size,e.items[i].digest);putchar('}');}puts("]}");free_entries(&e);return 0;
}

static int parse_octal(const unsigned char*p,size_t n,size_t*out){size_t v=0,i=0;while(i<n&&p[i]==' ')i++;size_t digits=i;for(;i<n&&p[i]>='0'&&p[i]<='7';i++){if(v>(SIZE_MAX-(size_t)(p[i]-'0'))/8)return -1;v=v*8+(size_t)(p[i]-'0');}if(i==digits)return -1;for(;i<n;i++)if(p[i]&&p[i]!=' ')return -1;*out=v;return 0;}
static int ungzip(const unsigned char*input,size_t n,unsigned char**out,size_t*outn){z_stream z={0};if(inflateInit2(&z,15+16)!=Z_OK)return -1;unsigned char*b=malloc(MAX_TAR);if(!b){inflateEnd(&z);return -1;}z.next_in=(Bytef*)input;z.avail_in=(uInt)n;z.next_out=b;z.avail_out=(uInt)MAX_TAR;int rc=inflate(&z,Z_FINISH);size_t used=MAX_TAR-z.avail_out;int valid=rc==Z_STREAM_END&&z.avail_in==0;inflateEnd(&z);if(!valid){free(b);return -1;}*out=b;*outn=used;return 0;}
static int valid_archive_path(const char*s,size_t n){if(!n||n>100||s[0]=='/'||s[n-1]=='/'||memchr(s,'\\',n)||!valid_utf8((const unsigned char*)s,n))return 0;size_t start=0;for(size_t i=0;i<=n;i++)if(i==n||s[i]=='/'){size_t l=i-start;if(!l||(l==1&&s[start]=='.')||(l==2&&s[start]=='.'&&s[start+1]=='.'))return 0;start=i+1;}return 1;}
static int all_zero(const unsigned char*p,size_t n){for(size_t i=0;i<n;i++)if(p[i])return 0;return 1;}
static int canonical_octal_zero(const unsigned char*p,size_t n){if(!n||p[n-1])return 0;for(size_t i=0;i<n-1;i++)if(p[i]!='0')return 0;return 1;}
static int parse_tar(unsigned char*tar,size_t n,Entries*e){if(n<1024)return -1;size_t off=0,total=0;while(off<n-1024){unsigned char*h=tar+off;if(!memcmp(h,"\0\0\0\0\0\0\0\0",8))return -1;if(memcmp(h+257,"ustar\0",6)||memcmp(h+263,"00",2)||!canonical_octal_zero(h+108,8)||!canonical_octal_zero(h+116,8)||!canonical_octal_zero(h+136,12)||!all_zero(h+157,100)||!all_zero(h+265,32)||!all_zero(h+297,32)||!all_zero(h+329,8)||!all_zero(h+337,8)||!all_zero(h+345,155)||!all_zero(h+500,12))return -1;size_t endname=0;while(endname<100&&h[endname])endname++;if(!valid_archive_path((char*)h,endname))return -1;if(endname<100)for(size_t i=endname+1;i<100;i++)if(h[i])return -1;size_t claimed,size,mode;if(parse_octal(h+148,8,&claimed)||parse_octal(h+124,12,&size)||parse_octal(h+100,8,&mode))return -1;unsigned sum=0;for(int i=0;i<512;i++)sum+=(i>=148&&i<156)?32:h[i];if(sum!=claimed||(h[156]!='0'&&h[156]!='5')||(h[156]=='0'&&!file_mode_ok(mode))||(h[156]=='5'&&(!dir_mode_ok(mode)||size)))return -1;if(size>MAX_ENTRY||total>MAX_TOTAL-size||e->count>=MAX_ENTRIES)return -1;total+=size;size_t padded=(size+511)/512*512;if(off>n-512-padded)return -1;Entry item={.path=strndup((char*)h,endname),.type=(char)h[156],.mode=(mode_t)mode,.size=size,.data=tar+off+512};if(!item.path)return -1;for(size_t i=0;i<e->count;i++)if(!strcmp(e->items[i].path,item.path)){free(item.path);return -1;}if(add_entry(e,item)<0){free(item.path);return -1;}for(size_t i=size;i<padded;i++)if(item.data[i])return -1;off+=512+padded;}
  if(off!=n-1024)return -1;for(size_t i=off;i<n;i++)if(tar[i])return -1;return 0;
}
typedef struct { char*path;int fd;mode_t mode;int depth; } OutDir;
typedef struct { OutDir*items;size_t count,cap; } OutDirs;
static int dir_find(OutDirs*d,const char*path){for(size_t i=0;i<d->count;i++)if(!strcmp(d->items[i].path,path))return (int)i;return -1;}
static int dir_add(OutDirs*d,const char*path,int fd,mode_t mode,int depth){if(d->count==d->cap){size_t n=d->cap?d->cap*2:32;OutDir*p=realloc(d->items,n*sizeof*p);if(!p)return -1;d->items=p;d->cap=n;}d->items[d->count]=(OutDir){strdup(path),fd,mode,depth};if(!d->items[d->count].path)return -1;return (int)d->count++;}
static int ensure_dir(OutDirs*d,const char*path,mode_t final_mode){int existing=dir_find(d,path);if(existing>=0){if(final_mode)d->items[existing].mode=final_mode;return existing;}char*copy=strdup(path);if(!copy)return -1;char*slash=strrchr(copy,'/');const char*leaf=copy;int parent=0,depth=1;if(slash){*slash=0;leaf=slash+1;parent=ensure_dir(d,copy,0);depth=d->items[parent].depth+1;}if(parent<0||mkdirat(d->items[parent].fd,leaf,0700)<0){free(copy);return -1;}int fd=openat(d->items[parent].fd,leaf,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);struct stat a,b;if(fd<0||fstat(fd,&a)<0||fstatat(d->items[parent].fd,leaf,&b,AT_SYMLINK_NOFOLLOW)<0||a.st_dev!=b.st_dev||a.st_ino!=b.st_ino){if(fd>=0)close(fd);free(copy);errno=ESTALE;return -1;}int index=dir_add(d,path,fd,final_mode?final_mode:0700,depth);free(copy);return index;}
static int cleanup_fd(int fd){int copy=dup(fd);if(copy<0)return -1;DIR*d=fdopendir(copy);if(!d){close(copy);return -1;}struct dirent*de;int rc=0;while((de=readdir(d))){if(!strcmp(de->d_name,".")||!strcmp(de->d_name,".."))continue;struct stat st;if(fstatat(fd,de->d_name,&st,AT_SYMLINK_NOFOLLOW)<0){rc=-1;break;}if(S_ISDIR(st.st_mode)){int child=openat(fd,de->d_name,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);if(child<0||cleanup_fd(child)<0){if(child>=0)close(child);rc=-1;break;}close(child);if(unlinkat(fd,de->d_name,AT_REMOVEDIR)<0){rc=-1;break;}}else if(unlinkat(fd,de->d_name,0)<0){rc=-1;break;}}closedir(d);return rc;}
static int command_verify(const char*archive_parent,const char*archive_leaf,const char*expected,const char*dest_parent,const char*dest_leaf){if(!valid_leaf(archive_leaf)||!valid_leaf(dest_leaf)||strlen(expected)!=64)return fail("invalid archive path argument");int ap=open_absolute_dir(archive_parent);if(ap<0)return fail("archive parent is unsafe");int af=openat(ap,archive_leaf,O_RDONLY|O_NOFOLLOW|O_CLOEXEC);close(ap);if(af<0)return fail("archive is not a safe regular file");struct stat ab,aa;if(fstat(af,&ab)<0||!S_ISREG(ab.st_mode)||ab.st_size<0||(size_t)ab.st_size>MAX_ARCHIVE){close(af);return fail("archive is not a safe regular file");}unsigned char*compressed=NULL;size_t cn=0;if(read_all_fd(af,&compressed,&cn,MAX_ARCHIVE)<0||fstat(af,&aa)<0||!same_stat(&ab,&aa)){close(af);free(compressed);return fail("archive changed while reading");}close(af);Sha sh;unsigned char dig[32];char digest[65];sha_init(&sh);sha_add(&sh,compressed,cn);sha_end(&sh,dig);hex(dig,32,digest);if(strcmp(digest,expected)){free(compressed);return fail("archive SHA-256 mismatch");}unsigned char*tar=NULL;size_t tn=0;if(ungzip(compressed,cn,&tar,&tn)<0){free(compressed);return fail("invalid or oversized gzip archive");}free(compressed);Entries e={0};if(parse_tar(tar,tn,&e)<0){free(tar);free_entries(&e);return fail("invalid archive format or limits");}
  int dp=open_absolute_dir(dest_parent);if(dp<0){free(tar);free_entries(&e);return fail("extraction parent must be a real directory");}if(mkdirat(dp,dest_leaf,0700)<0){int saved=errno;close(dp);free(tar);free_entries(&e);return fail(saved==EEXIST?"extraction root already exists (EEXIST)":"extraction root creation failed");}int root=openat(dp,dest_leaf,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);struct stat rootid,named;int ok=root>=0&&fstat(root,&rootid)==0&&fstatat(dp,dest_leaf,&named,AT_SYMLINK_NOFOLLOW)==0&&rootid.st_dev==named.st_dev&&rootid.st_ino==named.st_ino;OutDirs dirs={0};if(ok&&dir_add(&dirs,"",root,0700,0)<0)ok=0;
  for(size_t i=0;ok&&i<e.count;i++){Entry*x=&e.items[i];if(x->type=='5'){if(ensure_dir(&dirs,x->path,x->mode)<0)ok=0;continue;}char*copy=strdup(x->path);if(!copy){ok=0;break;}char*slash=strrchr(copy,'/');const char*leaf=copy;int parent=0;if(slash){*slash=0;leaf=slash+1;parent=ensure_dir(&dirs,copy,0);}if(parent<0){free(copy);ok=0;break;}int f=openat(dirs.items[parent].fd,leaf,O_WRONLY|O_CREAT|O_EXCL|O_NOFOLLOW|O_CLOEXEC,0600);struct stat before,after,pathstat;if(f<0||fstat(f,&before)<0||!S_ISREG(before.st_mode)||write_all(f,x->data,x->size)<0||fsync(f)<0||fchmod(f,x->mode)<0||fstat(f,&after)<0||before.st_dev!=after.st_dev||before.st_ino!=after.st_ino||after.st_size!=(off_t)x->size||fstatat(dirs.items[parent].fd,leaf,&pathstat,AT_SYMLINK_NOFOLLOW)<0||before.st_dev!=pathstat.st_dev||before.st_ino!=pathstat.st_ino)ok=0;if(f>=0)close(f);free(copy);}
  for(int depth=100;ok&&depth>=0;depth--)for(size_t i=0;i<dirs.count;i++)if(dirs.items[i].depth==depth&&fchmod(dirs.items[i].fd,dirs.items[i].mode)<0)ok=0;
  if(ok&&(fstatat(dp,dest_leaf,&named,AT_SYMLINK_NOFOLLOW)<0||named.st_dev!=rootid.st_dev||named.st_ino!=rootid.st_ino))ok=0;
  for(size_t i=1;i<dirs.count;i++)close(dirs.items[i].fd);if(!ok&&root>=0&&fstatat(dp,dest_leaf,&named,AT_SYMLINK_NOFOLLOW)==0&&named.st_dev==rootid.st_dev&&named.st_ino==rootid.st_ino){cleanup_fd(root);unlinkat(dp,dest_leaf,AT_REMOVEDIR);}if(root>=0)close(root);for(size_t i=0;i<dirs.count;i++)free(dirs.items[i].path);free(dirs.items);close(dp);if(!ok){free(tar);free_entries(&e);return fail("unsafe extraction destination or write failure");}
  printf("{\"sha256\":\"%s\",\"manifest\":[",digest);for(size_t i=0;i<e.count;i++){Entry*x=&e.items[i];if(i)putchar(',');printf("{\"path\":");json_string(x->path);printf(",\"type\":\"%s\",\"mode\":%u",x->type=='5'?"directory":"file",x->mode);if(x->type=='0'){Sha fs;unsigned char fdig[32];char fhex[65];sha_init(&fs);sha_add(&fs,x->data,x->size);sha_end(&fs,fdig);hex(fdig,32,fhex);printf(",\"size\":%zu,\"sha256\":\"%s\"",x->size,fhex);}putchar('}');}puts("]}");free(tar);free_entries(&e);return 0;
}
int main(int argc,char**argv){if(argc==6&&!strcmp(argv[1],"create"))return command_create(argv[2],argv[3],argv[4],argv[5]);if(argc==7&&!strcmp(argv[1],"verify"))return command_verify(argv[2],argv[3],argv[4],argv[5],argv[6]);return fail("usage: archive-helper create SOURCE_PARENT SOURCE_LEAF OUTPUT_PARENT OUTPUT_LEAF | verify ARCHIVE_PARENT ARCHIVE_LEAF SHA256 DEST_PARENT DEST_LEAF");}
