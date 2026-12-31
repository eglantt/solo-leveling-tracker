s=open('/tmp/ic/cut.py').read(); exec(s.split("for k in S:\n    a=rd(k)")[0])
for k in('box_crimson','box_purple','box_scarlet','box_shadow'):
    a=rd(k); L=nd.gaussian_filter(up(a[...,:3].max(2),1024),1.8); t={'box_shadow':.20}.get(k,.13)
    # край сдвигается внутрь, пока не встретит саму шкатулку, но не глубже 4 px исходника
    D=nd.distance_transform_edt(box); dark=box&(L<t); seed=~box; m=~nd.binary_propagation(seed,mask=seed|(dark&(D<16))); m&=box; m[520:]=box[520:]
    m=nd.binary_closing(np.pad(m,40),iterations=26)[40:-40,40:-40]&box; m=nd.binary_opening(m,iterations=8); m=nd.gaussian_filter(m.astype('float32'),5)>.5
    print(k,'снято точек края',int((box&~m).sum()/16)); save(k,a[...,:3],big(m),2.0)
