#define _DARWIN_C_SOURCE
#include <CommonCrypto/CommonDigest.h>
#include <dirent.h>
#include <errno.h>
#include <fcntl.h>
#include <limits.h>
#include <stdio.h>
#include <stdlib.h>
#include <string.h>
#include <sys/stat.h>
#include <unistd.h>

#define MARKER ".dunton-native-review.commit"
#define PREFIX ".dunton-native-review.txn."
#define QUARANTINE ".dunton-native-review.quarantine."
#define ROOT_FD 3
#define PARENT_FD 4
typedef struct{char tx[37],review[NAME_MAX+1],verdict[NAME_MAX+1],rh[65],vh[65];unsigned long long rb,vb,rd,ri,vd,vi;} Manifest;

static int leaf(const char*s){return s&&*s&&strcmp(s,".")&&strcmp(s,"..")&&!strchr(s,'/');}
static int uuid(const char*s){if(!s||strlen(s)!=36)return 0;for(int i=0;i<36;i++)if((i==8||i==13||i==18||i==23)?s[i]!='-':!((s[i]>='0'&&s[i]<='9')||(s[i]>='a'&&s[i]<='f')))return 0;return 1;}
static int hash(const char*s){if(!s||strlen(s)!=64)return 0;for(int i=0;i<64;i++)if(!((s[i]>='0'&&s[i]<='9')||(s[i]>='a'&&s[i]<='f')))return 0;return 1;}
static int number(const char*s,unsigned long long*out){char*end=NULL;errno=0;unsigned long long n=strtoull(s,&end,10);if(errno||!s[0]||*end)return -1;*out=n;return 0;}
static int same_stat(const struct stat*s,unsigned long long dev,unsigned long long ino){return(unsigned long long)s->st_dev==dev&&(unsigned long long)s->st_ino==ino;}
static int pinned_parent(const char*relative_path,unsigned long long root_dev,unsigned long long root_ino,unsigned long long parent_dev,unsigned long long parent_ino){
  struct stat root_stat,parent_stat,current_stat;if(fstat(ROOT_FD,&root_stat)||fstat(PARENT_FD,&parent_stat)||!S_ISDIR(root_stat.st_mode)||!S_ISDIR(parent_stat.st_mode)||!same_stat(&root_stat,root_dev,root_ino)||!same_stat(&parent_stat,parent_dev,parent_ino))return -1;
  int fd=dup(ROOT_FD);if(fd<0)return -1;if(strcmp(relative_path,".")){char*copy=strdup(relative_path),*save=NULL,*part=copy?strtok_r(copy,"/",&save):NULL;if(!copy){close(fd);return -1;}while(part){if(!leaf(part)){free(copy);close(fd);return -1;}int next=openat(fd,part,O_RDONLY|O_DIRECTORY|O_NOFOLLOW|O_CLOEXEC);close(fd);if(next<0){free(copy);return -1;}fd=next;part=strtok_r(NULL,"/",&save);}free(copy);}
  if(fstat(fd,&current_stat)||!same_stat(&current_stat,parent_dev,parent_ino)){close(fd);return -1;}return fd;
}
static int hashfd(int fd,char out[65],unsigned long long*bytes){CC_SHA256_CTX c;CC_SHA256_Init(&c);unsigned char b[65536],digest[CC_SHA256_DIGEST_LENGTH];*bytes=0;if(lseek(fd,0,SEEK_SET)<0)return -1;for(;;){ssize_t n=read(fd,b,sizeof b);if(n<0){if(errno==EINTR)continue;return -1;}if(!n)break;CC_SHA256_Update(&c,b,(CC_LONG)n);*bytes+=(unsigned long long)n;}CC_SHA256_Final(digest,&c);for(int i=0;i<CC_SHA256_DIGEST_LENGTH;i++)snprintf(out+i*2,3,"%02x",digest[i]);out[64]=0;return 0;}
static int parse(const char*s,Manifest*m){int used=0;int count=sscanf(s,"dunton-browser-review-publish/v1\t%36[^\t]\t%255[^\t]\t%llu\t%64[^\t]\t%llu\t%llu\t%255[^\t]\t%llu\t%64[^\t]\t%llu\t%llu\n%n",m->tx,m->review,&m->rb,m->rh,&m->rd,&m->ri,m->verdict,&m->vb,m->vh,&m->vd,&m->vi,&used);return count==11&&used==(int)strlen(s)&&uuid(m->tx)&&leaf(m->review)&&leaf(m->verdict)&&strcmp(m->review,m->verdict)&&m->rb&&m->vb&&hash(m->rh)&&hash(m->vh)?0:-1;}
static int readmanifest(int d,const char*n,Manifest*m){int f=openat(d,n,O_RDONLY|O_NOFOLLOW|O_CLOEXEC);if(f<0)return -1;struct stat s;if(fstat(f,&s)||!S_ISREG(s.st_mode)||(s.st_mode&0777)!=0400){close(f);return -1;}char b[2048];ssize_t z=read(f,b,sizeof b-1);close(f);if(z<=0||(size_t)z>=sizeof b-1)return -1;b[z]=0;return parse(b,m);}
static int owned(int d,const char*n,unsigned long long dev,unsigned long long ino,const char*h,unsigned long long bytes){int f=openat(d,n,O_RDONLY|O_NOFOLLOW|O_CLOEXEC);if(f<0)return 0;struct stat s;char got[65];unsigned long long count;int ok=!fstat(f,&s)&&same_stat(&s,dev,ino)&&!hashfd(f,got,&count)&&count==bytes&&!strcmp(got,h);close(f);return ok;}
static int emit_owned(int d,const char*n,unsigned long long dev,unsigned long long ino,const char*h,unsigned long long bytes){int f=openat(d,n,O_RDONLY|O_NOFOLLOW|O_CLOEXEC);if(f<0)return -1;struct stat s;char got[65];unsigned long long count;if(fstat(f,&s)||!same_stat(&s,dev,ino)||hashfd(f,got,&count)||count!=bytes||strcmp(got,h)||lseek(f,0,SEEK_SET)<0){close(f);return -1;}char b[65536];for(;;){ssize_t z=read(f,b,sizeof b);if(z<0){if(errno==EINTR)continue;close(f);return -1;}if(!z)break;ssize_t offset=0;while(offset<z){ssize_t written=write(STDOUT_FILENO,b+offset,(size_t)(z-offset));if(written<0){if(errno==EINTR)continue;close(f);return -1;}offset+=written;}}close(f);return 0;}
static void test_hook(const char*phase){static int fired=0;const char*selected=getenv("DUNTON_REVIEW_TEST_HOOK");if(fired||!selected||strcmp(selected,phase))return;fired=1;const char*ready=getenv("DUNTON_REVIEW_TEST_READY"),*resume=getenv("DUNTON_REVIEW_TEST_RESUME");if(!ready||!resume)return;int f=open(ready,O_WRONLY|O_CREAT|O_EXCL,0600);if(f>=0)close(f);for(int i=0;i<10000&&access(resume,F_OK);i++)usleep(1000);}
static int quarantine_owned(int d,const Manifest*m,const char*n,const char*tag,unsigned long long dev,unsigned long long ino,const char*h,unsigned long long bytes){
  char q[NAME_MAX+1];if(snprintf(q,sizeof q,"%s%s.%s",QUARANTINE,m->tx,tag)>=(int)sizeof q)return -1;
  if(!faccessat(d,q,F_OK,AT_SYMLINK_NOFOLLOW)){if(owned(d,q,dev,ino,h,bytes)){if(unlinkat(d,q,0))return -1;}else{return renameatx_np(d,q,d,n,RENAME_EXCL)?-1:0;}}
  if(renameatx_np(d,n,d,q,RENAME_EXCL))return errno==ENOENT?0:-1;
  int is_owned=owned(d,q,dev,ino,h,bytes);test_hook("cleanup-after-inspect");if(is_owned)return unlinkat(d,q,0);
  return renameatx_np(d,q,d,n,RENAME_EXCL)?-1:0;
}
static int cleanup(int d,const Manifest*m){int result=0;if(quarantine_owned(d,m,m->review,"review",m->rd,m->ri,m->rh,m->rb))result=-1;if(quarantine_owned(d,m,m->verdict,"verdict",m->vd,m->vi,m->vh,m->vb))result=-1;return result;}
static int same_manifest(const Manifest*a,const Manifest*b){return!strcmp(a->tx,b->tx)&&!strcmp(a->review,b->review)&&a->rb==b->rb&&!strcmp(a->rh,b->rh)&&a->rd==b->rd&&a->ri==b->ri&&!strcmp(a->verdict,b->verdict)&&a->vb==b->vb&&!strcmp(a->vh,b->vh)&&a->vd==b->vd&&a->vi==b->vi;}
static int quarantine_manifest(int d,const char*n,const Manifest*expected){char q[NAME_MAX+1];if(snprintf(q,sizeof q,"%s%s.manifest",QUARANTINE,expected->tx)>=(int)sizeof q||renameatx_np(d,n,d,q,RENAME_EXCL))return -1;Manifest got;if(!readmanifest(d,q,&got)&&same_manifest(&got,expected))return unlinkat(d,q,0);return renameatx_np(d,q,d,n,RENAME_EXCL)?-1:0;}
static int uuid_name(const char*s){return strlen(s)==strlen(PREFIX)+36&&!strncmp(s,PREFIX,strlen(PREFIX))&&uuid(s+strlen(PREFIX));}
static int recover(int d){
  int copy=dup(d);if(copy<0)return -1;DIR*dir=fdopendir(copy);if(!dir){close(copy);return -1;}struct dirent*e;while((e=readdir(dir)))if(!strncmp(e->d_name,QUARANTINE,strlen(QUARANTINE))){closedir(dir);return -1;}rewinddir(dir);
  while((e=readdir(dir)))if(uuid_name(e->d_name)){
    char original[NAME_MAX+1],mq[NAME_MAX+1];snprintf(original,sizeof original,"%s",e->d_name);if(snprintf(mq,sizeof mq,"%s%s.manifest",QUARANTINE,original+strlen(PREFIX))>=(int)sizeof mq||renameatx_np(d,original,d,mq,RENAME_EXCL)){closedir(dir);return -1;}
    Manifest m,committed;if(readmanifest(d,mq,&m)){if(renameatx_np(d,mq,d,original,RENAME_EXCL)){closedir(dir);return -1;}closedir(dir);return -1;}
    int is_committed=!readmanifest(d,MARKER,&committed)&&!strcmp(m.tx,committed.tx);char rt[NAME_MAX+1],vt[NAME_MAX+1];snprintf(rt,sizeof rt,"%s%s.r",PREFIX,m.tx);snprintf(vt,sizeof vt,"%s%s.v",PREFIX,m.tx);
    if((!is_committed&&cleanup(d,&m))||quarantine_owned(d,&m,rt,"review-temp",m.rd,m.ri,m.rh,m.rb)||quarantine_owned(d,&m,vt,"verdict-temp",m.vd,m.vi,m.vh,m.vb)){closedir(dir);return -1;}
    if(unlinkat(d,mq,0)){closedir(dir);return -1;}
  }
  closedir(dir);return fsync(d);
}
static int copyfile(int d,const char*name,const char*source,struct stat*out,char hash[65],unsigned long long*bytes){int in=open(source,O_RDONLY|O_NOFOLLOW|O_CLOEXEC),f=openat(d,name,O_RDWR|O_CREAT|O_EXCL|O_NOFOLLOW|O_CLOEXEC,0600);if(in<0||f<0){if(in>=0)close(in);if(f>=0)close(f);return -1;}char b[65536];for(;;){ssize_t n=read(in,b,sizeof b);if(n<0){if(errno==EINTR)continue;close(in);close(f);return -1;}if(!n)break;for(ssize_t o=0;o<n;){ssize_t w=write(f,b+o,(size_t)(n-o));if(w<0){if(errno==EINTR)continue;close(in);close(f);return -1;}o+=w;}}close(in);int ok=!fsync(f)&&!fstat(f,out)&&!hashfd(f,hash,bytes);close(f);return ok?0:-1;}
static int write_manifest(int d,const char*n,const Manifest*m){int f=openat(d,n,O_WRONLY|O_CREAT|O_EXCL|O_NOFOLLOW|O_CLOEXEC,0600);if(f<0)return -1;char b[2048];int z=snprintf(b,sizeof b,"dunton-browser-review-publish/v1\t%s\t%s\t%llu\t%s\t%llu\t%llu\t%s\t%llu\t%s\t%llu\t%llu\n",m->tx,m->review,m->rb,m->rh,m->rd,m->ri,m->verdict,m->vb,m->vh,m->vd,m->vi);int ok=z>0&&z<(int)sizeof b&&write(f,b,(size_t)z)==z&&!fchmod(f,0400)&&!fsync(f);close(f);return ok?0:-1;}
static void hold(const char*phase){const char*v=getenv("DUNTON_REVIEW_HOLD");if(v&&!strcmp(v,phase))sleep(30);}
int main(int c,char**v){
  if(c<7)return 2;unsigned long long root_dev,root_ino,parent_dev,parent_ino;if(number(v[3],&root_dev)||number(v[4],&root_ino)||number(v[5],&parent_dev)||number(v[6],&parent_ino))return 2;int d=pinned_parent(v[2],root_dev,root_ino,parent_dev,parent_ino);if(d<0)return 3;
  if(getenv("DUNTON_REVIEW_PAUSE"))sleep(1);
  if(!strcmp(v[1],"recover")&&c==7){int r=recover(d);close(d);return r?4:0;}
  if(!strcmp(v[1],"verify")&&c==9){Manifest m;int ok=!readmanifest(d,MARKER,&m)&&!strcmp(m.review,v[7])&&!strcmp(m.verdict,v[8]);if(ok)ok=dprintf(STDOUT_FILENO,"%llu %llu\n",m.rb,m.vb)>0;if(ok)ok=!emit_owned(d,m.review,m.rd,m.ri,m.rh,m.rb)&&!emit_owned(d,m.verdict,m.vd,m.vi,m.vh,m.vb);close(d);return ok?0:5;}
  char transaction_name[NAME_MAX+1];if(c==12)snprintf(transaction_name,sizeof transaction_name,"%s%s",PREFIX,v[11]);if(strcmp(v[1],"publish")||c!=12||!leaf(v[7])||!leaf(v[8])||!uuid_name(transaction_name)){close(d);return 2;}if(recover(d)){close(d);return 4;}
  Manifest m={0};snprintf(m.tx,sizeof m.tx,"%s",v[11]);snprintf(m.review,sizeof m.review,"%s",v[7]);snprintf(m.verdict,sizeof m.verdict,"%s",v[8]);char rt[NAME_MAX+1],vt[NAME_MAX+1],tn[NAME_MAX+1];snprintf(rt,sizeof rt,"%s%s.r",PREFIX,m.tx);snprintf(vt,sizeof vt,"%s%s.v",PREFIX,m.tx);snprintf(tn,sizeof tn,"%s%s",PREFIX,m.tx);struct stat rs,vs;
  if(copyfile(d,rt,v[9],&rs,m.rh,&m.rb)){close(d);return 6;}m.rd=(unsigned long long)rs.st_dev;m.ri=(unsigned long long)rs.st_ino;
  if(copyfile(d,vt,v[10],&vs,m.vh,&m.vb)){quarantine_owned(d,&m,rt,"review-temp",m.rd,m.ri,m.rh,m.rb);close(d);return 6;}m.vd=(unsigned long long)vs.st_dev;m.vi=(unsigned long long)vs.st_ino;
  if(write_manifest(d,tn,&m)||fsync(d)||linkat(d,rt,d,m.review,0)){close(d);return 7;}hold("after-review");const char*crash=getenv("DUNTON_REVIEW_CRASH");if(crash&&!strcmp(crash,"after-review"))_exit(91);
  if(linkat(d,vt,d,m.verdict,0)){cleanup(d,&m);close(d);return 8;}hold("after-verdict");if(crash&&!strcmp(crash,"after-verdict"))_exit(92);
  if(linkat(d,tn,d,MARKER,0)||fsync(d)){cleanup(d,&m);close(d);return 9;}
  int result=quarantine_owned(d,&m,rt,"review-temp",m.rd,m.ri,m.rh,m.rb)||quarantine_owned(d,&m,vt,"verdict-temp",m.vd,m.vi,m.vh,m.vb)||quarantine_manifest(d,tn,&m)||fsync(d);close(d);return result?10:0;
}
