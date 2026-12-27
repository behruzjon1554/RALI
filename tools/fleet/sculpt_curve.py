def curve(K):   # monoton kub (pchip) - scipy bo'lmasa ham ishlaydi
    K=sorted(K); x=[k[0] for k in K]; v=[k[1] for k in K]; n=len(K); h=[x[i+1]-x[i] for i in range(n-1)]; d=[(v[i+1]-v[i])/h[i] for i in range(n-1)]; m=[0]*n
    if n==1: return lambda y: v[0]
    m[0]=d[0]; m[-1]=d[-1]
    for i in range(1,n-1): m[i]=0 if d[i-1]*d[i]<=0 else (lambda a,b:(a+b)/(a/d[i-1]+b/d[i]))(2*h[i]+h[i-1],h[i]+2*h[i-1])
    def f(y):
        y=min(max(y,x[0]),x[-1]); i=max(0,min(n-2,sum(1 for q in x if q<=y)-1)); t=(y-x[i])/h[i]
        return (2*t**3-3*t*t+1)*v[i]+(t**3-2*t*t+t)*h[i]*m[i]+(-2*t**3+3*t*t)*v[i+1]+(t**3-t*t)*h[i]*m[i+1]
    return f
